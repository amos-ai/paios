package dev.paios.briefing;

import static dev.paios.briefing.Samples.answer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.AdditionalAnswers.delegatesTo;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Supplier;

import dev.paios.briefing.ai.AiClient;
import dev.paios.briefing.ai.AiException;
import dev.paios.briefing.ai.AiException.Kind;
import dev.paios.briefing.ai.AiReply;
import dev.paios.briefing.ai.AiRequest;
import dev.paios.briefing.ai.FakeAiClient;
import dev.paios.common.ConflictException;
import dev.paios.common.ExternalServiceException;
import dev.paios.common.LimitReachedException;
import dev.paios.common.NotConfiguredException;
import dev.paios.dashboard.DashboardService;
import dev.paios.dashboard.dto.DashboardResponse;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.EnumSource.Mode;
import org.mockito.ArgumentCaptor;

class BriefingServiceTest {

    private static final String GOOD = answer(41L, 7L, 23L);
    /** Already the 16th in Rome: the briefing was started on the 15th and finished after midnight. */
    private static final Instant AFTER_MIDNIGHT = Instant.parse("2026-01-15T23:00:30.123456789Z");

    private final BriefingRepository repository = mock(BriefingRepository.class);
    private final DashboardService dashboards = mock(DashboardService.class);
    private final FakeAiClient ai = new FakeAiClient();
    private final BriefingService service = service(ai);

    @BeforeEach
    void aNormalDay() {
        when(dashboards.dashboard()).thenReturn(Samples.dashboard());
        // The id is only given by the database.
        when(repository.save(any())).thenAnswer(call -> {
            Briefing saved = mock(Briefing.class, delegatesTo(call.getArgument(0)));
            doReturn(1L).when(saved).getId();
            return saved;
        });
    }

    @Test
    void savesWhatWasSentAndSaidForTheDayItIsAbout() {
        ai.willReply(GOOD);

        var response = service.generate();

        var saved = ArgumentCaptor.forClass(Briefing.class);
        verify(repository).save(saved.capture());
        assertThat(saved.getValue().getBriefingDate()).isEqualTo(Samples.TODAY);
        assertThat(saved.getValue().getCreatedAt()).isEqualTo(Instant.parse("2026-01-15T23:00:30.123456Z"));
        assertThat(saved.getValue().getInputSnapshot()).isEqualTo(ContextBuilder.build(Samples.dashboard()));
        assertThat(saved.getValue().getPromptVersion()).isEqualTo(PromptBuilder.VERSION);
        assertThat(saved.getValue().getProvider()).isEqualTo("fake");
        assertThat(response.focus()).extracting("title").containsExactly("Send application to Acme Example Ltd",
                "Interview two restaurant owners", "Draft the bakery demo page");
        assertThat(response.focus()).extracting("nextAction").containsExactly("Step 41", "Step 7", "Step 23");
    }

    @ParameterizedTest
    @EnumSource(value = Kind.class, names = { "UNAVAILABLE", "INVALID" })
    void triesOnceMoreWhenThatCanHelp(Kind kind) {
        ai.willFail(kind);
        ai.willReply(GOOD);

        assertThat(service.generate().summary()).isEqualTo("A full day.");
        assertThat(ai.requests()).hasSize(2);
    }

    @Test
    void refusesAnAnswerThatReordersTheTasksTwice() {
        ai.willReply(answer(7L, 41L, 23L));
        ai.willReply(answer(23L, 41L, 7L));

        assertThatThrownBy(service::generate).isInstanceOf(ExternalServiceException.class)
                .hasMessageContaining("order");
        assertThat(ai.requests()).hasSize(2);
        verify(repository, never()).save(any());
    }

    @ParameterizedTest
    @EnumSource(value = Kind.class, mode = Mode.EXCLUDE, names = { "UNAVAILABLE", "INVALID", "NOT_CONFIGURED" })
    void givesUpAtOnceWhenTryingAgainCannotHelp(Kind kind) {
        ai.willFail(kind);

        assertThat(catchThrowable(service::generate))
                .isInstanceOf(kind == Kind.REJECTED ? NotConfiguredException.class : ExternalServiceException.class);
        assertThat(ai.requests()).hasSize(1);
        verify(repository, never()).save(any());
    }

    @Test
    void doesNotKeepTheUserWaitingForAProviderThatAsksForLong() {
        var calls = new AtomicReference<>(0);
        var busy = service(client(() -> {
            calls.set(calls.get() + 1);
            throw new AiException(Kind.UNAVAILABLE, "Down", Duration.ofMinutes(2), null);
        }));

        assertThatThrownBy(busy::generate).isInstanceOf(ExternalServiceException.class);
        assertThat(calls).hasValue(1);
    }

    @Test
    void saysSoWithoutAKey() {
        ai.setConfigured(false);

        assertThatThrownBy(service::generate).isInstanceOf(NotConfiguredException.class);
        assertThat(service.latest().configured()).isFalse();
    }

    @Test
    void stopsAtTheDailyLimit() {
        when(repository.countByBriefingDate(Samples.TODAY)).thenReturn((long) BriefingService.MAX_A_DAY);

        assertThatThrownBy(service::generate).isInstanceOf(LimitReachedException.class);
        assertThat(ai.requests()).isEmpty();
    }

    @Test
    void asksNothingWithoutFocusTasks() {
        var day = Samples.dashboard();
        when(dashboards.dashboard()).thenReturn(new DashboardResponse(day.today(), List.of(), day.plan(),
                day.attention(), day.areas(), day.notConsidered()));

        assertThatThrownBy(service::generate).isInstanceOf(ConflictException.class);
        assertThat(ai.requests()).isEmpty();
    }

    @Test
    void generatesOneAtATimeAndIsFreeAgainAfterwards() {
        var second = new AtomicReference<Throwable>();
        var self = new AtomicReference<BriefingService>();
        self.set(service(client(() -> {
            // While the first is waiting for its answer, someone clicks again.
            if (second.get() == null) {
                second.set(CompletableFuture.supplyAsync(() -> catchThrowable(self.get()::generate)).join());
            }
            return new AiReply(GOOD, "fake", "fake-model", null, null);
        })));

        self.get().generate();
        self.get().generate();

        assertThat(second.get()).isInstanceOf(ConflictException.class).hasMessageContaining("already");
    }

    private BriefingService service(AiClient client) {
        return new BriefingService(repository, dashboards, client,
                Clock.fixed(AFTER_MIDNIGHT, ZoneId.of("Europe/Rome")));
    }

    private static AiClient client(Supplier<AiReply> reply) {
        return new AiClient() {
            @Override
            public boolean configured() {
                return true;
            }

            @Override
            public AiReply generate(AiRequest request) {
                return reply.get();
            }
        };
    }
}
