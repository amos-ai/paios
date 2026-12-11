package dev.paios.task;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;

import jakarta.persistence.EntityManager;

import com.jayway.jsonpath.JsonPath;

import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectService;
import dev.paios.project.ProjectStatus;
import dev.paios.project.dto.ProjectRequest;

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
class TaskApiTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    ProjectService projects;

    @Autowired
    EntityManager entityManager;

    long projectId;

    @BeforeEach
    void createProject() {
        projectId = project("Test project", ProjectStatus.ACTIVE);
    }

    @Test
    void createsThenReadsATask() throws Exception {
        String body = postJson(valid())
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", startsWith("/api/tasks/")))
                .andExpect(jsonPath("$.projectName").value("Test project"))
                .andExpect(jsonPath("$.dueDate").value("2026-02-01"))
                .andExpect(jsonPath("$.completedAt").isEmpty())
                .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(body, "$.id");
        flushAndClear();

        mvc.perform(get("/api/tasks/{id}", id))
                .andExpect(status().isOk())
                .andExpect(content().json(body));
    }

    @Test
    void marksAnOldTaskAsOverdue() throws Exception {
        postJson(valid().replace("2026-02-01", LocalDate.now().minusDays(3).toString()))
                .andExpect(jsonPath("$.overdue").value(true))
                .andExpect(jsonPath("$.dueToday").value(false));
    }

    @Test
    void completedAtCannotBeSentByTheClient() throws Exception {
        postJson(valid().replace("\"title\"", "\"completedAt\":\"2020-01-01T00:00:00Z\",\"title\""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.completedAt").isEmpty());
    }

    @Test
    void combinesFilters() throws Exception {
        create("open high", "HIGH", "TODO");
        create("open low", "LOW", "BLOCKED");
        create("finished", "HIGH", "DONE");
        flushAndClear();

        titles("").andExpect(jsonPath("$[*].title").value(contains("open high", "open low")));
        titles("&priority=HIGH").andExpect(jsonPath("$[*].title").value(contains("open high")));
        titles("&status=DONE").andExpect(jsonPath("$[*].title").value(contains("finished")));
        titles("&status=DONE&status=BLOCKED&sort=TITLE")
                .andExpect(jsonPath("$[*].title").value(contains("finished", "open low")));
        titles("&status=TODO&priority=LOW").andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void tasksOfAnArchivedProjectAreHiddenUntilItIsNamed() throws Exception {
        create("hidden task xyz", "LOW", "TODO");
        projects.archive(projectId);
        flushAndClear();

        mvc.perform(get("/api/tasks"))
                .andExpect(jsonPath("$[?(@.title == 'hidden task xyz')]").isEmpty());
        titles("").andExpect(jsonPath("$[0].projectStatus").value("ARCHIVED"));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            "title":"Write CV"       | "title":"  "              | title
            "priority":"HIGH"        | "priority":null           | priority
            "priority":"HIGH"        | "priority":0              | priority
            "status":"TODO"          | "status":"LATER"          | status
            "dueDate":"2026-02-01"   | "dueDate":"2026-02-30"    | dueDate
            "dueDate":"2026-02-01"   | "dueDate":"tomorrow"      | dueDate
            "dueDate":"2026-02-01"   | "dueDate":20000           | dueDate
            "dueDate":"2026-02-01"   | "dueDate":"1999-12-31"    | dueDate
            "dueDate":"2026-02-01"   | "dueDate":"+20266-01-01"  | dueDate
            """)
    void rejectsInvalidFieldByName(String valid, String invalid, String field) throws Exception {
        postJson(valid().replace(valid, invalid))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors." + field).isNotEmpty());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            null        | must not be null
            9999999999  | project does not exist
            """)
    void rejectsAMissingProject(String id, String message) throws Exception {
        postJson(valid().replace("\"projectId\":" + projectId, "\"projectId\":" + id))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.projectId").value(message));
    }

    @Test
    void rejectsAnArchivedProject() throws Exception {
        projects.archive(projectId);

        postJson(valid())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Validation failed"))
                .andExpect(jsonPath("$.errors.projectId").value("project is archived"));
    }

    @Test
    void rejectsNonJsonBodies() throws Exception {
        mvc.perform(post("/api/tasks").contentType("text/plain").content(valid()))
                .andExpect(status().isUnsupportedMediaType());
    }

    @ParameterizedTest
    @CsvSource({ "status=NOPE", "priority=URGENT", "sort=dueDate", "projectId=abc" })
    void rejectsUnknownQueryValues(String query) throws Exception {
        mvc.perform(get("/api/tasks?" + query)).andExpect(status().isBadRequest());
    }

    @Test
    void unknownIdIsNotFound() throws Exception {
        mvc.perform(get("/api/tasks/{id}", Long.MAX_VALUE))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Task " + Long.MAX_VALUE + " was not found"));
    }

    @Test
    void completesAndReopens() throws Exception {
        int id = createdId();

        setStatus(id, "DONE").andExpect(status().isOk()).andExpect(jsonPath("$.completedAt").isNotEmpty());
        flushAndClear();
        mvc.perform(get("/api/tasks/{id}", id)).andExpect(jsonPath("$.status").value("DONE"));

        setStatus(id, "TODO").andExpect(jsonPath("$.completedAt").isEmpty());
        flushAndClear();
        mvc.perform(get("/api/tasks/{id}", id)).andExpect(jsonPath("$.completedAt").isEmpty());
    }

    @Test
    void updateReplacesTheWholeTask() throws Exception {
        int id = createdId();
        long other = project("Other project", ProjectStatus.PLANNED);

        putJson(id, """
                {"projectId":%d,"title":"Renamed","priority":"LOW","status":"DONE"}""".formatted(other))
                .andExpect(status().isOk());
        flushAndClear();

        mvc.perform(get("/api/tasks/{id}", id))
                .andExpect(jsonPath("$.projectName").value("Other project"))
                .andExpect(jsonPath("$.title").value("Renamed"))
                .andExpect(jsonPath("$.description").isEmpty())
                .andExpect(jsonPath("$.dueDate").isEmpty())
                .andExpect(jsonPath("$.completedAt").isNotEmpty());
    }

    @Test
    void invalidUpdateAndStatusAreRejected() throws Exception {
        int id = createdId();

        putJson(id, valid().replace("HIGH", "URGENT")).andExpect(jsonPath("$.errors.priority").isNotEmpty());
        setStatus(id, "LATER").andExpect(jsonPath("$.errors.status").isNotEmpty());
        mvc.perform(patch("/api/tasks/{id}/status", id).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(jsonPath("$.errors.status").value("must not be null"));
    }

    @Test
    void deletesATask() throws Exception {
        int id = createdId();

        mvc.perform(delete("/api/tasks/{id}", id)).andExpect(status().isNoContent());
        flushAndClear();

        mvc.perform(get("/api/tasks/{id}", id)).andExpect(status().isNotFound());
    }

    @Test
    void changingAnUnknownTaskIsNotFound() throws Exception {
        putJson(Long.MAX_VALUE, valid()).andExpect(status().isNotFound());
        setStatus(Long.MAX_VALUE, "DONE").andExpect(status().isNotFound());
        mvc.perform(delete("/api/tasks/{id}", Long.MAX_VALUE)).andExpect(status().isNotFound());
    }

    private int createdId() throws Exception {
        String body = postJson(valid()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private ResultActions putJson(long id, String json) throws Exception {
        return mvc.perform(put("/api/tasks/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions setStatus(long id, String status) throws Exception {
        return mvc.perform(patch("/api/tasks/{id}/status", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"" + status + "\"}"));
    }

    private long project(String name, ProjectStatus status) {
        return projects.create(new ProjectRequest(name, ProjectCategory.RESTOS, Priority.LOW, status, null)).id();
    }

    private String valid() {
        return """
                {"projectId":%d,"title":"Write CV","description":"One page","priority":"HIGH",
                 "status":"TODO","dueDate":"2026-02-01"}""".formatted(projectId);
    }

    private void create(String title, String priority, String status) throws Exception {
        postJson(valid().replace("Write CV", title).replace("HIGH", priority).replace("TODO", status))
                .andExpect(status().isCreated());
    }

    /** Lists the test project's tasks, so rows from elsewhere cannot interfere. */
    private ResultActions titles(String query) throws Exception {
        return mvc.perform(get("/api/tasks?projectId=" + projectId + query)).andExpect(status().isOk());
    }

    private ResultActions postJson(String json) throws Exception {
        return mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private void flushAndClear() {
        entityManager.flush();
        entityManager.clear();
    }
}
