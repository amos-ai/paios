package dev.paios.planning;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.LocalDate;

import jakarta.persistence.EntityManager;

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
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/** The API from HTTP to database. Every test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class PlanningApiTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    ProjectService projects;

    @Autowired
    TaskService tasks;

    @Autowired
    EntityManager entityManager;

    @Autowired
    Clock clock;

    LocalDate today;
    long projectId;
    long first;
    long second;

    @BeforeEach
    void createTasks() {
        today = LocalDate.now(clock);
        projectId = projects.create(new ProjectRequest("Planning test", ProjectCategory.RESTOS, Priority.LOW,
                ProjectStatus.ACTIVE, null)).id();
        first = task("First");
        second = task("Second");
    }

    @Test
    void todayIsAnEmptyDayUntilSomethingIsSaved() throws Exception {
        mvc.perform(get("/api/days/today"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(today.toString()))
                .andExpect(jsonPath("$.today").value(today.toString()))
                .andExpect(jsonPath("$.planEditable").value(true));
    }

    @Test
    void addsOneTaskAtTheEndWithoutTouchingTheRestOfThePlan() throws Exception {
        plan(today, "[\"Ship it\"]", String.valueOf(second)).andExpect(status().isOk());

        add(today, first).andExpect(status().isOk());
        add(today, first).andExpect(status().isOk());
        flushAndClear();

        day(today)
                .andExpect(jsonPath("$.tasks[*].title").value(contains("Second", "First")))
                .andExpect(jsonPath("$.outcomes[*].text").value(contains("Ship it")));
    }

    @Test
    void addingToAnEmptyLaterDayCreatesItsPlan() throws Exception {
        add(today.plusDays(1), first)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tasks[*].title").value(contains("First")));
    }

    @Test
    void addingFollowsTheSameRulesAsPlanning() throws Exception {
        long done = tasks.create(new TaskRequest(projectId, "Done", null, Priority.LOW, TaskStatus.DONE, null)).id();

        add(today.minusDays(1), first).andExpect(status().isConflict());
        add(today, done).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.taskId").exists());
        add(today, 999_999).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.taskId").exists());
        mvc.perform(post("/api/days/" + today + "/tasks").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cannotAddToAFullPlan() throws Exception {
        String fifty = java.util.stream.IntStream.range(0, 50)
                .mapToObj(n -> String.valueOf(task("Task " + n)))
                .collect(java.util.stream.Collectors.joining(","));
        plan(today, "[]", fifty).andExpect(status().isOk());

        add(today, first).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.taskId").exists());
    }

    private ResultActions add(LocalDate date, long taskId) throws Exception {
        return mvc.perform(post("/api/days/" + date + "/tasks")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"taskId\":" + taskId + "}"));
    }

    @Test
    void savesReordersAndShrinksAPlan() throws Exception {
        plan(today, "[\"Ship it\",\"\",\"Rest\"]", first + "," + second).andExpect(status().isOk());
        flushAndClear();

        day(today)
                .andExpect(jsonPath("$.outcomes[*].position").value(contains(1, 3)))
                .andExpect(jsonPath("$.tasks[*].title").value(contains("First", "Second")))
                .andExpect(jsonPath("$.planned").value(2))
                .andExpect(jsonPath("$.completed").value(0));

        plan(today, "[]", second + "," + first)
                .andExpect(jsonPath("$.tasks[*].title").value(contains("Second", "First")));
        flushAndClear();
        plan(today, "[]", String.valueOf(first)).andExpect(jsonPath("$.planned").value(1));
        flushAndClear();

        day(today).andExpect(jsonPath("$.tasks[*].title").value(contains("First")));
    }

    @Test
    void completingATaskCountsOnTheDay() throws Exception {
        plan(today, "[]", String.valueOf(first));

        tasks.changeStatus(first, TaskStatus.DONE);

        day(today)
                .andExpect(jsonPath("$.completed").value(1))
                .andExpect(jsonPath("$.tasks[0].completedOnDay").value(true));
    }

    @Test
    void theSameTaskCanBePlannedOnSeveralDays() throws Exception {
        plan(today, "[]", String.valueOf(first)).andExpect(status().isOk());
        plan(today.plusDays(1), "[]", String.valueOf(first)).andExpect(status().isOk());
    }

    @Test
    void aPastPlanIsLockedButItsReviewIsNot() throws Exception {
        LocalDate yesterday = today.minusDays(1);

        plan(yesterday, "[]", "").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Past plans cannot be changed"));
        review(yesterday, "{\"accomplishments\":\"Caught up\"}").andExpect(status().isOk());
        flushAndClear();

        day(yesterday).andExpect(jsonPath("$.review.accomplishments").value("Caught up"));
    }

    @Test
    void aFutureDayCannotBeReviewed() throws Exception {
        review(today.plusDays(1), "{}").andExpect(status().isConflict());
    }

    @Test
    void savingTheReviewLeavesThePlanAlone() throws Exception {
        plan(today, "[\"Ship it\"]", String.valueOf(first));

        review(today, "{\"blockers\":\"Slow build\",\"lessons\":\"  \"}")
                .andExpect(jsonPath("$.review.blockers").value("Slow build"))
                .andExpect(jsonPath("$.review.lessons").isEmpty())
                .andExpect(jsonPath("$.outcomes[0].text").value("Ship it"))
                .andExpect(jsonPath("$.planned").value(1));
    }

    @Test
    void ticksAnOutcome() throws Exception {
        plan(today, "[\"Ship it\"]", "");

        mvc.perform(json(put("/api/days/{date}/outcomes/1", today), "{\"achieved\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.outcomes[0].achieved").value(true));
        mvc.perform(json(put("/api/days/{date}/outcomes/2", today), "{\"achieved\":true}"))
                .andExpect(status().isNotFound());
        mvc.perform(json(put("/api/days/{date}/outcomes/1", today), "{}"))
                .andExpect(jsonPath("$.errors.achieved").isNotEmpty());
    }

    @Test
    void refusesAnArchivedProjectsTaskButKeepsOneAlreadyPlanned() throws Exception {
        plan(today, "[]", String.valueOf(first));
        projects.archive(projectId);

        plan(today, "[]", first + "," + second)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.taskIds").value("\"Second\" belongs to an archived project"));
        plan(today, "[]", String.valueOf(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tasks[0].projectStatus").value("ARCHIVED"));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            {"outcomes":["a","b","c","d"],"taskIds":[]}  | outcomes
            {"taskIds":[]}                               | outcomes
            {"outcomes":[]}                              | taskIds
            {"outcomes":[],"taskIds":[9999999999]}       | taskIds
            """)
    void rejectsAnInvalidPlan(String body, String field) throws Exception {
        mvc.perform(json(put("/api/days/{date}/plan", today), body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors." + field).isNotEmpty());
    }

    @Test
    void rejectsTextThatIsTooLong() throws Exception {
        plan(today, "[\"" + "x".repeat(201) + "\"]", "").andExpect(status().isBadRequest());
        review(today, "{\"reflections\":\"" + "x".repeat(4001) + "\"}")
                .andExpect(jsonPath("$.errors.reflections").isNotEmpty());
    }

    @ParameterizedTest
    @CsvSource({ "tomorrow", "2026-02-30", "12.01.2026", "1999-12-31", "+20266-01-01" })
    void rejectsABadDate(String date) throws Exception {
        mvc.perform(get("/api/days/{date}", date)).andExpect(status().isBadRequest());
    }

    @Test
    void deletingATaskDropsItFromTheFutureAndRemembersCompletedWork() throws Exception {
        plan(today, "[]", first + "," + second);
        plan(today.plusDays(1), "[]", String.valueOf(second));
        tasks.changeStatus(first, TaskStatus.DONE);

        tasks.delete(first);
        tasks.delete(second);
        flushAndClear();

        day(today)
                .andExpect(jsonPath("$.tasks[*].title").value(contains("First")))
                .andExpect(jsonPath("$.tasks[0].removed").value(true))
                .andExpect(jsonPath("$.completed").value(1));
        day(today.plusDays(1)).andExpect(jsonPath("$.planned").value(0));
        // The remembered row survives a later save of the plan.
        plan(today, "[]", "").andExpect(jsonPath("$.planned").value(1));
    }

    @Test
    void historySummarisesSavedDays() throws Exception {
        plan(today, "[\"Ship it\"]", first + "," + second);
        review(today.minusDays(3), "{\"lessons\":\"Start earlier\"}");
        tasks.changeStatus(first, TaskStatus.DONE);
        flushAndClear();

        mvc.perform(get("/api/days"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].date").value(contains(today.toString(), today.minusDays(3).toString())))
                .andExpect(jsonPath("$[0].planned").value(2))
                .andExpect(jsonPath("$[0].completed").value(1))
                .andExpect(jsonPath("$[0].outcomesSet").value(1))
                .andExpect(jsonPath("$[1].reviewed").value(true));
        mvc.perform(get("/api/days?from={from}&to={to}", today, today))
                .andExpect(jsonPath("$[*].date").value(contains(today.toString())));
    }

    @ParameterizedTest
    @CsvSource({ "from=nope", "from=2026-02-01&to=2026-01-01", "from=2020-01-01&to=2026-01-01" })
    void rejectsABadHistoryRange(String query) throws Exception {
        mvc.perform(get("/api/days?" + query)).andExpect(status().isBadRequest());
    }

    private long task(String title) {
        return tasks.create(new TaskRequest(projectId, title, null, Priority.LOW, TaskStatus.TODO, null)).id();
    }

    private ResultActions day(LocalDate date) throws Exception {
        return mvc.perform(get("/api/days/{date}", date)).andExpect(status().isOk());
    }

    private ResultActions plan(LocalDate date, String outcomes, String taskIds) throws Exception {
        return mvc.perform(json(put("/api/days/{date}/plan", date),
                "{\"outcomes\":" + outcomes + ",\"taskIds\":[" + taskIds + "]}"));
    }

    private ResultActions review(LocalDate date, String body) throws Exception {
        return mvc.perform(json(put("/api/days/{date}/review", date), body));
    }

    private static org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder json(
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private void flushAndClear() {
        entityManager.flush();
        entityManager.clear();
    }
}
