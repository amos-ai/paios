package dev.paios.briefing;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.concurrent.locks.ReentrantLock;
import java.util.stream.IntStream;

import dev.paios.briefing.ai.AiClient;
import dev.paios.briefing.ai.AiException;
import dev.paios.briefing.ai.AiReply;
import dev.paios.briefing.dto.BriefingResponse;
import dev.paios.briefing.dto.LatestBriefingResponse;
import dev.paios.common.ConflictException;
import dev.paios.common.DateRange;
import dev.paios.common.ExternalServiceException;
import dev.paios.common.LimitReachedException;
import dev.paios.common.NotConfiguredException;
import dev.paios.dashboard.DashboardService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Java has chosen the focus tasks before the AI is asked, and refuses an answer that changes them.
 * Not transactional, unlike the other services: an answer can take minutes, and a transaction would
 * hold a database connection all that time. Each repository call has its own.
 */
@Service
public class BriefingService {

    static final int MAX_A_DAY = 5;
    private static final int ATTEMPTS = 2;
    private static final Duration LONGEST_WAIT = Duration.ofSeconds(5);
    private static final Logger log = LoggerFactory.getLogger(BriefingService.class);

    private final BriefingRepository repository;
    private final DashboardService dashboards;
    private final AiClient ai;
    private final Clock clock;
    /** One at a time, so that a second click cannot pass the daily limit or be paid for twice. */
    private final ReentrantLock generating = new ReentrantLock();

    BriefingService(BriefingRepository repository, DashboardService dashboards, AiClient ai, Clock clock) {
        this.repository = repository;
        this.dashboards = dashboards;
        this.ai = ai;
        this.clock = clock;
    }

    public BriefingResponse generate() {
        if (!generating.tryLock()) {
            throw new ConflictException("A briefing is already being generated");
        }
        try {
            BriefingContext context = ContextBuilder.build(dashboards.dashboard());
            if (remaining(context.date()) == 0) {
                throw new LimitReachedException("Today's %d briefings are used up".formatted(MAX_A_DAY));
            }
            if (context.focus().isEmpty()) {
                throw new ConflictException("There is no focus task to write a briefing about");
            }
            return toResponse(ask(context));
        } finally {
            generating.unlock();
        }
    }

    public LatestBriefingResponse latest() {
        LocalDate today = LocalDate.now(clock);
        return new LatestBriefingResponse(today, ai.configured(), remaining(today),
                repository.findFirstByOrderByIdDesc().map(BriefingService::toResponse).orElse(null));
    }

    /** Newest first. */
    public List<BriefingResponse> history(LocalDate from, LocalDate to) {
        DateRange range = DateRange.of(from, to, LocalDate.now(clock));
        return repository.findByBriefingDateBetweenOrderByIdDesc(range.first(), range.last()).stream()
                .map(BriefingService::toResponse)
                .toList();
    }

    /** Only an answer that passes every check is saved. */
    private Briefing ask(BriefingContext context) {
        List<Long> chosen = context.focus().stream().map(BriefingContext.Focus::taskId).toList();
        for (int attempt = 1;; attempt++) {
            try {
                AiReply reply = ai.generate(PromptBuilder.build(context));
                BriefingContent content = ResponseValidator.validate(reply.text(), chosen);
                return repository.save(new Briefing(context, content, PromptBuilder.VERSION, reply,
                        Instant.now(clock).truncatedTo(ChronoUnit.MICROS)));
            } catch (AiException e) {
                log.warn("Briefing attempt {} failed: {} ({})", attempt, e.kind(), e.getMessage());
                if (attempt == ATTEMPTS || !e.kind().worthRetrying() || !waitFor(e.retryAfter())) {
                    throw forTheUser(e);
                }
            }
        }
    }

    /** False if the provider asks for more patience than a waiting user has. */
    private static boolean waitFor(Duration wait) {
        if (wait == null) {
            return true;
        }
        if (wait.compareTo(LONGEST_WAIT) > 0) {
            return false;
        }
        try {
            Thread.sleep(wait);
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private static RuntimeException forTheUser(AiException e) {
        return switch (e.kind()) {
            case NOT_CONFIGURED, REJECTED -> new NotConfiguredException(e.getMessage(), e);
            default -> new ExternalServiceException(e.getMessage(), e);
        };
    }

    /** Failed attempts do not count. */
    private int remaining(LocalDate date) {
        return (int) Math.max(0, MAX_A_DAY - repository.countByBriefingDate(date));
    }

    private static BriefingResponse toResponse(Briefing briefing) {
        BriefingContent content = briefing.getContent();
        // Same tasks in the same order: that was checked before saving.
        List<BriefingContext.Focus> sent = briefing.getInputSnapshot().focus();
        return new BriefingResponse(briefing.getId(), briefing.getBriefingDate(), briefing.getCreatedAt(),
                briefing.getModel(), content.summary(),
                IntStream.range(0, sent.size())
                        .mapToObj(i -> new BriefingResponse.Focus(sent.get(i).taskId(), sent.get(i).title(),
                                content.focus().get(i).reason(), content.focus().get(i).nextAction()))
                        .toList(),
                content.risks(), content.concerns());
    }
}
