package dev.paios.task;

import java.time.Instant;
import java.time.LocalDate;

import dev.paios.project.Priority;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Refers to its project by id only, so this module cannot reach into project entities. */
@Entity
@Table(name = "tasks")
class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long projectId;
    private String title;
    private String description;

    @Enumerated(EnumType.STRING)
    private Priority priority;

    @Enumerated(EnumType.STRING)
    private TaskStatus status;

    private LocalDate dueDate;
    private Instant completedAt;
    private Instant createdAt;
    private Instant updatedAt;

    /** For JPA. */
    protected Task() {
    }

    Task(long projectId, String title, String description, Priority priority, TaskStatus status,
            LocalDate dueDate, Instant now) {
        this.createdAt = now;
        update(projectId, title, description, priority, status, dueDate, now);
    }

    void update(long projectId, String title, String description, Priority priority, TaskStatus status,
            LocalDate dueDate, Instant now) {
        this.projectId = projectId;
        this.title = title;
        this.description = description;
        this.priority = priority;
        this.dueDate = dueDate;
        this.updatedAt = now;
        changeStatus(status, now);
    }

    /** completedAt follows the status. Setting the current status again changes nothing. */
    void changeStatus(TaskStatus newStatus, Instant now) {
        if (newStatus != status) {
            status = newStatus;
            completedAt = newStatus == TaskStatus.DONE ? now : null;
            updatedAt = now;
        }
    }

    Long getId() {
        return id;
    }

    Long getProjectId() {
        return projectId;
    }

    String getTitle() {
        return title;
    }

    String getDescription() {
        return description;
    }

    Priority getPriority() {
        return priority;
    }

    TaskStatus getStatus() {
        return status;
    }

    LocalDate getDueDate() {
        return dueDate;
    }

    Instant getCompletedAt() {
        return completedAt;
    }

    Instant getCreatedAt() {
        return createdAt;
    }

    Instant getUpdatedAt() {
        return updatedAt;
    }
}
