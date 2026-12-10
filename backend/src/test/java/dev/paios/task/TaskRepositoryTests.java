package dev.paios.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.time.LocalDate;

import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectService;
import dev.paios.project.ProjectStatus;
import dev.paios.project.dto.ProjectRequest;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

/** Checks the entity against the real schema. Every test is rolled back. */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class TaskRepositoryTests {

    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");

    @Autowired
    TaskRepository repository;

    @Autowired
    ProjectService projects;

    @Autowired
    EntityManager entityManager;

    @Autowired
    JdbcTemplate jdbc;

    long projectId;

    @BeforeEach
    void createProject() {
        projectId = projects.create(new ProjectRequest("Example", ProjectCategory.RESTOS, Priority.LOW,
                ProjectStatus.ACTIVE, null)).id();
    }

    @Test
    void databaseAcceptsEveryJavaValue() {
        for (Priority priority : Priority.values()) {
            save(priority, TaskStatus.TODO);
        }
        for (TaskStatus status : TaskStatus.values()) {
            save(Priority.LOW, status);
        }
    }

    @Test
    void savedTaskReadsBackUnchanged() {
        Task saved = save(Priority.HIGH, TaskStatus.DONE);
        entityManager.clear();

        Task found = repository.findById(saved.getId()).orElseThrow();

        assertThat(found).usingRecursiveComparison().isEqualTo(saved);
    }

    @ParameterizedTest
    @CsvSource(nullValues = "null", textBlock = """
            '  ',  HIGH,   TODO,   null,       null
            title, URGENT, TODO,   null,       null
            title, HIGH,   PAUSED, null,       null
            title, HIGH,   TODO,   1999-12-31, null
            title, HIGH,   TODO,   2100-01-01, null
            title, HIGH,   DONE,   null,       null
            title, HIGH,   TODO,   null,       2026-01-15
            """)
    void databaseRejectsInvalidRows(String title, String priority, String status, String dueDate,
            String completedAt) {
        assertThatThrownBy(() -> insert(projectId, title, priority, status, dueDate, completedAt))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void databaseRejectsAnUnknownProject() {
        assertThatThrownBy(() -> insert(Long.MAX_VALUE, "title", "HIGH", "TODO", null, null))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private void insert(long project, String title, String priority, String status, String dueDate,
            String completedAt) {
        jdbc.update("""
                INSERT INTO tasks (project_id, title, priority, status, due_date, completed_at, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?::date, ?::timestamptz, now(), now())""",
                project, title, priority, status, dueDate, completedAt);
    }

    private Task save(Priority priority, TaskStatus status) {
        return repository.saveAndFlush(new Task(projectId, "Example", "Notes", priority, status,
                LocalDate.parse("2026-02-01"), NOW));
    }
}
