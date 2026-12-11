package dev.paios.planning;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

/** Checks the entities against the real schema. Every test is rolled back. */
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class PlanningRepositoryTests {

    private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");
    private static final LocalDate DATE = LocalDate.parse("2026-01-15");

    @Autowired
    DailyRecordRepository records;

    @Autowired
    PlannedTaskRepository planned;

    @Autowired
    EntityManager entityManager;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void recordReadsBackUnchanged() {
        DailyRecord record = new DailyRecord(DATE, NOW);
        record.setOutcomes(List.of("one", "two", "three"), NOW);
        record.setAchieved(2, true, NOW);
        record.setReview("done", "stuck", "learned", "left", "fine", NOW);
        record = records.saveAndFlush(record);
        entityManager.clear();

        assertThat(records.findById(DATE).orElseThrow()).usingRecursiveComparison().isEqualTo(record);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "INSERT INTO daily_records (record_date, created_at, updated_at) VALUES ('1999-12-31', now(), now())",
            "UPDATE daily_records SET outcome_1_achieved = true",
            "INSERT INTO planned_tasks (record_date, position) VALUES ('2026-01-15', 0)",
            "INSERT INTO planned_tasks (record_date, position, removed_title) VALUES ('2026-01-16', 0, 'x')",
            "INSERT INTO planned_tasks (record_date, position, removed_title) VALUES ('2026-01-15', -1, 'x')",
    })
    void databaseRejectsInvalidRows(String sql) {
        records.saveAndFlush(new DailyRecord(DATE, NOW));

        assertThatThrownBy(() -> jdbc.update(sql)).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void aTaskCanBeOnADayOnlyOnce() {
        records.saveAndFlush(new DailyRecord(DATE, NOW));
        long taskId = insertTask();
        planned.saveAndFlush(new PlannedTask(DATE, taskId, 0));

        assertThatThrownBy(() -> planned.saveAndFlush(new PlannedTask(DATE, taskId, 1)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    /** A task cannot disappear from history unless its title was kept first. */
    @Test
    void aPlannedTaskCannotBeDeletedWithoutLeavingATitle() {
        records.saveAndFlush(new DailyRecord(DATE, NOW));
        long taskId = insertTask();
        planned.saveAndFlush(new PlannedTask(DATE, taskId, 0));

        assertThatThrownBy(() -> jdbc.update("DELETE FROM tasks WHERE id = ?", taskId))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private long insertTask() {
        Long project = jdbc.queryForObject("""
                INSERT INTO projects (name, category, priority, status, created_at, updated_at)
                VALUES ('p', 'RESTOS', 'LOW', 'ACTIVE', now(), now()) RETURNING id""", Long.class);
        return jdbc.queryForObject("""
                INSERT INTO tasks (project_id, title, priority, status, created_at, updated_at)
                VALUES (?, 't', 'LOW', 'TODO', now(), now()) RETURNING id""", Long.class, project);
    }
}
