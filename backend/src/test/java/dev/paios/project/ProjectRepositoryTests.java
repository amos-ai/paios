package dev.paios.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;

import jakarta.persistence.EntityManager;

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
class ProjectRepositoryTests {

    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");

    @Autowired
    ProjectRepository repository;

    @Autowired
    EntityManager entityManager;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void databaseAcceptsEveryJavaValue() {
        for (ProjectCategory category : ProjectCategory.values()) {
            save(category, Priority.HIGH, ProjectStatus.ACTIVE);
        }
        for (Priority priority : Priority.values()) {
            save(ProjectCategory.RESTOS, priority, ProjectStatus.ACTIVE);
        }
        for (ProjectStatus status : ProjectStatus.values()) {
            save(ProjectCategory.RESTOS, Priority.LOW, status);
        }
    }

    @Test
    void savedProjectReadsBackUnchanged() {
        Project saved = save(ProjectCategory.TRADING, Priority.MEDIUM, ProjectStatus.ON_HOLD);
        entityManager.clear();

        Project found = repository.findById(saved.getId()).orElseThrow();

        assertThat(found).usingRecursiveComparison().isEqualTo(saved);
    }

    @ParameterizedTest
    @CsvSource({
            "'   ', RESTOS, HIGH, ACTIVE",
            "name, OTHER, HIGH, ACTIVE",
            "name, RESTOS, URGENT, ACTIVE",
            "name, RESTOS, HIGH, DELETED",
            "name, RESTOS, , ACTIVE",
            "name, RESTOS, HIGH, ",
    })
    void databaseRejectsInvalidRows(String name, String category, String priority, String status) {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO projects (name, category, priority, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, now(), now())""", name, category, priority, status))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private Project save(ProjectCategory category, Priority priority, ProjectStatus status) {
        return repository.saveAndFlush(new Project("Example", category, priority, status, "Goal", NOW));
    }
}
