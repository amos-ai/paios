package dev.paios.project;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.persistence.EntityManager;

import com.jayway.jsonpath.JsonPath;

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
class ProjectApiTests {

    private static final String VALID = """
            {"name":"Portfolio","category":"SOFTWARE_ENGINEERING","priority":"HIGH",
             "status":"ACTIVE","objective":"Get interviews"}""";

    @Autowired
    MockMvc mvc;

    @Autowired
    EntityManager entityManager;

    @Test
    void createsThenReadsAProject() throws Exception {
        String body = postJson(VALID)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Portfolio"))
                .andExpect(jsonPath("$.createdAt").exists())
                .andReturn().getResponse().getContentAsString();
        int id = JsonPath.read(body, "$.id");
        flushAndClear();

        mvc.perform(get("/api/projects/{id}", id))
                .andExpect(status().isOk())
                .andExpect(content().json(body));
    }

    @Test
    void createPointsToTheNewProject() throws Exception {
        postJson(VALID).andExpect(header().string("Location", containsString("/api/projects/")));
    }

    @Test
    void listHidesArchivedUnlessAskedFor() throws Exception {
        postJson(VALID.replace("Portfolio", "Test live"));
        postJson(VALID.replace("Portfolio", "Test gone").replace("ACTIVE", "ARCHIVED"));

        mvc.perform(get("/api/projects"))
                .andExpect(jsonPath("$[?(@.name == 'Test live')]").isNotEmpty())
                .andExpect(jsonPath("$[?(@.name == 'Test gone')]").isEmpty());
        mvc.perform(get("/api/projects?status=ARCHIVED"))
                .andExpect(jsonPath("$[?(@.name == 'Test live')]").isEmpty())
                .andExpect(jsonPath("$[?(@.name == 'Test gone')]").isNotEmpty());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            "name":"Portfolio"                 | "name":"   "          | name
            "category":"SOFTWARE_ENGINEERING"  | "category":null       | category
            "priority":"HIGH"                  | "priority":null       | priority
            "status":"ACTIVE"                  | "unused":"x"          | status
            "priority":"HIGH"                  | "priority":"URGENT"   | priority
            "priority":"HIGH"                  | "priority":0          | priority
            "status":"ACTIVE"                  | "status":"active"     | status
            "category":"SOFTWARE_ENGINEERING"  | "category":""         | category
            """)
    void rejectsInvalidFieldByName(String valid, String invalid, String field) throws Exception {
        postJson(VALID.replace(valid, invalid))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Validation failed"))
                .andExpect(jsonPath("$.errors." + field).isNotEmpty());
    }

    @ParameterizedTest
    @CsvSource({ "Portfolio, name, 121", "Get interviews, objective, 2001" })
    void rejectsTextThatIsTooLong(String valid, String field, int length) throws Exception {
        postJson(VALID.replace(valid, "x".repeat(length)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors." + field).isNotEmpty());
    }

    @Test
    void unknownValueErrorListsTheAllowedOnes() throws Exception {
        postJson(VALID.replace("HIGH", "URGENT"))
                .andExpect(jsonPath("$.errors.priority").value("must be one of: HIGH, MEDIUM, LOW"));
    }

    @Test
    void rejectsBrokenJson() throws Exception {
        postJson("{\"name\":").andExpect(status().isBadRequest());
    }

    /** A website can send these content types to localhost without a preflight. */
    @ParameterizedTest
    @CsvSource({ "text/plain", "application/x-www-form-urlencoded" })
    void rejectsNonJsonBodies(String contentType) throws Exception {
        mvc.perform(post("/api/projects").contentType(contentType).content(VALID))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void unknownIdIsNotFound() throws Exception {
        mvc.perform(get("/api/projects/{id}", Long.MAX_VALUE))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Project " + Long.MAX_VALUE + " was not found"));
    }

    @Test
    void unknownStatusFilterIsRejected() throws Exception {
        mvc.perform(get("/api/projects?status=NOPE")).andExpect(status().isBadRequest());
    }

    @Test
    void updateReplacesTheWholeProject() throws Exception {
        int id = createProject();

        putJson(id, """
                {"name":"Renamed","category":"RESTOS","priority":"LOW","status":"ON_HOLD"}""")
                .andExpect(status().isOk());
        flushAndClear();

        mvc.perform(get("/api/projects/{id}", id))
                .andExpect(jsonPath("$.name").value("Renamed"))
                .andExpect(jsonPath("$.category").value("RESTOS"))
                .andExpect(jsonPath("$.priority").value("LOW"))
                .andExpect(jsonPath("$.status").value("ON_HOLD"))
                .andExpect(jsonPath("$.objective").isEmpty());
    }

    @Test
    void invalidUpdateIsRejected() throws Exception {
        int id = createProject();

        putJson(id, VALID.replace("HIGH", "URGENT"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.priority").isNotEmpty());
    }

    @Test
    void archivesAndRestores() throws Exception {
        int id = createProject();

        mvc.perform(put("/api/projects/{id}/archive", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARCHIVED"));
        mvc.perform(put("/api/projects/{id}/archive", id)).andExpect(status().isOk());
        flushAndClear();
        mvc.perform(get("/api/projects/{id}", id)).andExpect(jsonPath("$.status").value("ARCHIVED"));

        putJson(id, VALID).andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void updatingOrArchivingAnUnknownIdIsNotFound() throws Exception {
        putJson(Long.MAX_VALUE, VALID).andExpect(status().isNotFound());
        mvc.perform(put("/api/projects/{id}/archive", Long.MAX_VALUE)).andExpect(status().isNotFound());
    }

    @Test
    void deletesAnEmptyProject() throws Exception {
        int id = createProject();

        mvc.perform(delete("/api/projects/{id}", id)).andExpect(status().isNoContent());
        flushAndClear();

        mvc.perform(get("/api/projects/{id}", id)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/projects/{id}", id)).andExpect(status().isNotFound());
    }

    @ParameterizedTest
    @CsvSource({"TODO, ACTIVE", "DONE, ACTIVE", "TODO, ARCHIVED"})
    void refusesToDeleteAProjectWithTasksUntilTheyAreGone(String taskStatus, String projectStatus) throws Exception {
        int id = createProject();
        String task = mvc.perform(post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content("""
                {"projectId":%d,"title":"Write CV","priority":"HIGH","status":"%s"}""".formatted(id, taskStatus)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        putJson(id, VALID.replace("ACTIVE", projectStatus)).andExpect(status().isOk());

        mvc.perform(delete("/api/projects/{id}", id))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("1 task,")));
        mvc.perform(get("/api/projects/{id}", id)).andExpect(status().isOk());

        int taskId = JsonPath.read(task, "$.id");
        mvc.perform(delete("/api/tasks/{id}", taskId)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/projects/{id}", id)).andExpect(status().isNoContent());
        flushAndClear();
    }

    private int createProject() throws Exception {
        String body = postJson(VALID).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private ResultActions putJson(long id, String json) throws Exception {
        return mvc.perform(put("/api/projects/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions postJson(String json) throws Exception {
        return mvc.perform(post("/api/projects").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private void flushAndClear() {
        entityManager.flush();
        entityManager.clear();
    }
}
