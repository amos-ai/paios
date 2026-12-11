package dev.paios.planning;

import java.time.Instant;
import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A task on one day's plan. Once the task is deleted, taskId is null and the removed fields remain. */
@Entity
@Table(name = "planned_tasks")
class PlannedTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDate recordDate;
    private Long taskId;
    private int position;
    private String removedTitle;
    private Instant removedCompletedAt;

    /** For JPA. */
    protected PlannedTask() {
    }

    PlannedTask(LocalDate recordDate, long taskId, int position) {
        this.recordDate = recordDate;
        this.taskId = taskId;
        this.position = position;
    }

    void moveTo(int position) {
        this.position = position;
    }

    /** Keeps what history needs just before the task is deleted. */
    void remember(String title, Instant completedAt) {
        removedTitle = title;
        removedCompletedAt = completedAt;
    }

    LocalDate getRecordDate() {
        return recordDate;
    }

    Long getTaskId() {
        return taskId;
    }

    int getPosition() {
        return position;
    }

    String getRemovedTitle() {
        return removedTitle;
    }

    Instant getRemovedCompletedAt() {
        return removedCompletedAt;
    }
}
