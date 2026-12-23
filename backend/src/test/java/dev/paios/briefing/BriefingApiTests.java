package dev.paios.briefing;

import static dev.paios.briefing.Samples.answer;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import jakarta.persistence.EntityManager;

import dev.paios.briefing.ai.AiException.Kind;
import dev.paios.briefing.ai.AiReply;
import dev.paios.briefing.ai.FakeAiClient;
import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectService;
import dev.paios.project.ProjectStatus;
import dev.paios.project.dto.ProjectRequest;
import dev.paios.task.TaskService;
import dev.paios.task.TaskStatus;
import dev.paios.task.dto.TaskRequest;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** The API from HTTP to database, with a fake AI. Every test is rolled back, except where it says otherwise. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class BriefingApiTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    ProjectService projects;

    @Autowired
    TaskService tasks;

    @Autowired
    BriefingRepository repository;

    @Autowired
    FakeAiClient ai;

    @Autowired
    EntityManager entityManager;

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    Clock clock;

    LocalDate today;

    @BeforeEach
    void start() {
        ai.reset();
        today = LocalDate.now(clock);
    }

    @Test
    void generatesSavesAndReadsBackABriefing() throws Exception {
        long id = focusTask("Apply");
        ai.willReply(answer(id));

        generate().andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value(today.toString()))
                .andExpect(jsonPath("$.model").value("fake-model"))
                .andExpect(jsonPath("$.focus[0].taskId").value(id))
                .andExpect(jsonPath("$.focus[0].title").value("Apply"));
        entityManager.flush();
        entityManager.clear();
        // The briefing keeps the title it was written about.
        tasks.delete(id);

        mvc.perform(get("/api/briefings/latest")).andExpect(status().isOk())
                .andExpect(jsonPath("$.today").value(today.toString()))
                .andExpect(jsonPath("$.configured").value(true))
                .andExpect(jsonPath("$.remainingToday").value(4))
                .andExpect(jsonPath("$.briefing.summary").value("A full day."))
                .andExpect(jsonPath("$.briefing.focus[0].title").value("Apply"))
                .andExpect(jsonPath("$.briefing.focus[0].reason").value("Reason " + id))
                .andExpect(jsonPath("$.briefing.risks").value(contains("One is late.")))
                .andExpect(jsonPath("$.briefing.concerns").value(empty()));
    }

    @Test
    void latestIsAnAnswerEvenBeforeTheFirstBriefing() throws Exception {
        ai.setConfigured(false);

        mvc.perform(get("/api/briefings/latest")).andExpect(status().isOk())
                .andExpect(jsonPath("$.configured").value(false))
                .andExpect(jsonPath("$.remainingToday").value(5))
                .andExpect(jsonPath("$.briefing").value(nullValue()));
    }

    @Test
    void reportsEachProblemWithItsStatusAndSavesNothing() throws Exception {
        generate().andExpect(status().isConflict());

        focusTask("Apply");
        ai.willFail(Kind.TIMEOUT);
        generate().andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.detail").value("Fake failure: TIMEOUT"));
        ai.setConfigured(false);
        generate().andExpect(status().isServiceUnavailable());
        // The rest of the app does not notice.
        mvc.perform(get("/api/dashboard")).andExpect(status().isOk());

        assertThat(repository.count()).isZero();
    }

    @Test
    void theSixthBriefingOfADayIsRefusedButYesterdaysDoNotCount() throws Exception {
        long id = focusTask("Apply");
        for (int i = 0; i < 5; i++) {
            save(today.minusDays(1));
        }
        for (int i = 0; i < 5; i++) {
            ai.willReply(answer(id));
            generate().andExpect(status().isCreated());
        }

        generate().andExpect(status().isTooManyRequests()).andExpect(jsonPath("$.detail").exists());
        mvc.perform(get("/api/briefings/latest")).andExpect(jsonPath("$.remainingToday").value(0));
    }

    /** What another website could send without asking: no body, a form or plain text. */
    @ParameterizedTest
    @ValueSource(strings = { "", "application/x-www-form-urlencoded", "multipart/form-data", "text/plain" })
    void refusesAPostThatAnotherWebsiteCouldMake(String type) throws Exception {
        focusTask("Apply");
        var request = post("/api/briefings");

        mvc.perform(type.isEmpty() ? request : request.contentType(type).content("{}"))
                .andExpect(status().isUnsupportedMediaType());
        assertThat(ai.requests()).isEmpty();
    }

    @Test
    void historyIsNewestFirstWithinTheDatesAskedFor() throws Exception {
        save(today.minusDays(40));
        save(today.minusDays(2));
        save(today);

        mvc.perform(get("/api/briefings")).andExpect(jsonPath("$[*].date")
                .value(contains(today.toString(), today.minusDays(2).toString())));
        mvc.perform(get("/api/briefings?from=" + today.minusDays(50) + "&to=" + today.minusDays(30)))
                .andExpect(jsonPath("$[*].date").value(contains(today.minusDays(40).toString())));
        mvc.perform(get("/api/briefings?from=" + today + "&to=" + today.minusDays(1)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.from").exists());
    }

    @Test
    void storesTheSnapshotAsJsonAndTokenCountsOnlyIfKnown() {
        Briefing saved = save(today);
        entityManager.clear();

        Briefing read = repository.findById(saved.getId()).orElseThrow();
        assertThat(read.getInputSnapshot()).isEqualTo(saved.getInputSnapshot());
        assertThat(read.getContent()).isEqualTo(saved.getContent());
        assertThat(read.getInputTokens()).isNull();
        assertThat(jdbc.queryForObject("select input_snapshot -> 'focus' -> 0 ->> 'title' from daily_briefings where id = ?",
                String.class, saved.getId())).isEqualTo("Send application to Acme Example Ltd");
    }

    @Test
    void theDatabaseRefusesContentThatIsNotAnObject() {
        assertThatThrownBy(() -> jdbc.update("""
                insert into daily_briefings (briefing_date, content, input_snapshot, prompt_version, provider, model, created_at)
                values (current_date, '[]', '{}', 1, 'fake', 'fake', now())"""))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    /** Not rolled back, because the test must not hold a transaction itself. It deletes what it made. */
    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void holdsNoTransactionWhileTheAiIsThinking() throws Exception {
        long project = project();
        long task = tasks.create(new TaskRequest(project, "Apply", null, Priority.HIGH, TaskStatus.TODO, null)).id();
        try {
            ai.willFail(Kind.TIMEOUT);
            generate().andExpect(status().isBadGateway());

            assertThat(ai.requests()).hasSize(1);
            assertThat(ai.calledInTransaction()).isFalse();
        } finally {
            tasks.delete(task);
            projects.delete(project);
        }
    }

    private ResultActions generate() throws Exception {
        return mvc.perform(post("/api/briefings").contentType(MediaType.APPLICATION_JSON).content("{}"));
    }

    private Briefing save(LocalDate date) {
        BriefingContext day = ContextBuilder.build(Samples.dashboard());
        var context = new BriefingContext(date, day.focus(), day.otherUrgent(),
                day.blocked(), day.todaysPlan(), day.openTasksByArea());
        BriefingContent content = ResponseValidator.validate(answer(41L, 7L, 23L), Samples.CHOSEN);
        return repository.saveAndFlush(new Briefing(context, content, 1,
                new AiReply("", "fake", "fake-model", null, null),
                Instant.now(clock).truncatedTo(ChronoUnit.MICROS)));
    }

    private long focusTask(String title) {
        return tasks.create(new TaskRequest(project(), title, null, Priority.HIGH, TaskStatus.TODO, null)).id();
    }

    private long project() {
        return projects.create(new ProjectRequest("Briefing test", ProjectCategory.SOFTWARE_ENGINEERING,
                Priority.HIGH, ProjectStatus.ACTIVE, null)).id();
    }
}
