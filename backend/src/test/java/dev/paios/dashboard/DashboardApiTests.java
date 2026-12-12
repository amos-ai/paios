package dev.paios.dashboard;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.LocalDate;

import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectService;
import dev.paios.project.ProjectStatus;
import dev.paios.project.dto.ProjectRequest;
import dev.paios.task.TaskService;
import dev.paios.task.TaskStatus;
import dev.paios.task.dto.TaskRequest;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/** The API from HTTP to database. Every test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class DashboardApiTests {

    @Autowired
    MockMvc mvc;

    @Autowired
    ProjectService projects;

    @Autowired
    TaskService tasks;

    @Autowired
    Clock clock;

    @Test
    void anEmptyDatabaseGivesAnEmptyDashboard() throws Exception {
        mvc.perform(get("/api/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.today").value(LocalDate.now(clock).toString()))
                .andExpect(jsonPath("$.focus").value(empty()))
                .andExpect(jsonPath("$.plan.planned").value(0))
                .andExpect(jsonPath("$.areas[*].open").value(contains(0, 0, 0, 0)));
    }

    @Test
    void recommendsAndSortsWorkByWhatNeedsAttention() throws Exception {
        LocalDate today = LocalDate.now(clock);
        long job = project("Job", ProjectCategory.SOFTWARE_ENGINEERING, ProjectStatus.ACTIVE);
        long sites = project("Sites", ProjectCategory.WEBSITE_BUSINESS, ProjectStatus.PLANNED);
        long rest = project("Rest", ProjectCategory.RESTOS, ProjectStatus.ACTIVE);
        long trading = project("Trades", ProjectCategory.TRADING, ProjectStatus.ACTIVE);
        long old = project("Old", ProjectCategory.RESTOS, ProjectStatus.ACTIVE);
        long apply = task(job, "Apply", TaskStatus.TODO, null);
        task(job, "Waiting", TaskStatus.BLOCKED, today.minusDays(1));
        task(sites, "Demo", TaskStatus.TODO, today);
        task(rest, "Interview", TaskStatus.TODO, today.minusDays(2));
        task(trading, "Journal", TaskStatus.TODO, today);
        task(job, "Finished", TaskStatus.DONE, today);
        task(old, "Archived", TaskStatus.TODO, today);
        projects.archive(old);
        mvc.perform(put("/api/days/" + today + "/plan")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"outcomes\":[\"Ship\"],\"taskIds\":[" + apply + "]}"))
                .andExpect(status().isOk());

        mvc.perform(get("/api/dashboard"))
                .andExpect(jsonPath("$.focus[*].task.title").value(contains("Apply", "Interview")))
                .andExpect(jsonPath("$.focus[*].slotRule").value(contains("TOP_AREA", "URGENT_ELSEWHERE")))
                .andExpect(jsonPath("$.focus[*].inPlan").value(contains(true, false)))
                .andExpect(jsonPath("$.focus[1].facts.daysOverdue").value(2))
                .andExpect(jsonPath("$.plan.planned").value(1))
                .andExpect(jsonPath("$.plan.outcomesSet").value(1))
                .andExpect(jsonPath("$.attention.urgent[*].title").value(contains("Interview", "Demo")))
                .andExpect(jsonPath("$.attention.blocked[*].title").value(contains("Waiting")))
                .andExpect(jsonPath("$.attention.trading[*].title").value(contains("Journal")))
                .andExpect(jsonPath("$.areas[*].category")
                        .value(contains("SOFTWARE_ENGINEERING", "WEBSITE_BUSINESS", "RESTOS", "TRADING")))
                .andExpect(jsonPath("$.areas[*].open").value(contains(2, 1, 1, 1)))
                .andExpect(jsonPath("$.areas[*].urgent").value(contains(1, 1, 1, 1)))
                .andExpect(jsonPath("$.notConsidered.inactiveProjectTasks").value(1));
    }

    @Test
    void focusCanBeAskedForALaterDayButNotAPastOne() throws Exception {
        LocalDate today = LocalDate.now(clock);

        mvc.perform(get("/api/focus")).andExpect(jsonPath("$.date").value(today.toString()));
        mvc.perform(get("/api/focus?date=" + today.plusDays(1)))
                .andExpect(jsonPath("$.date").value(today.plusDays(1).toString()));
        mvc.perform(get("/api/focus?date=" + today.minusDays(1)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.date").exists());
        mvc.perform(get("/api/focus?date=nonsense")).andExpect(status().isBadRequest());
    }

    private long project(String name, ProjectCategory category, ProjectStatus status) {
        return projects.create(new ProjectRequest(name, category, Priority.MEDIUM, status, null)).id();
    }

    private long task(long project, String title, TaskStatus status, LocalDate due) {
        return tasks.create(new TaskRequest(project, title, null, Priority.MEDIUM, status, due)).id();
    }
}
