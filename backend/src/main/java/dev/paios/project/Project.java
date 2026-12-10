package dev.paios.project;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "projects")
class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @Enumerated(EnumType.STRING)
    private ProjectCategory category;

    @Enumerated(EnumType.STRING)
    private Priority priority;

    @Enumerated(EnumType.STRING)
    private ProjectStatus status;

    private String objective;
    private Instant createdAt;
    private Instant updatedAt;

    /** For JPA. */
    protected Project() {
    }

    Project(String name, ProjectCategory category, Priority priority, ProjectStatus status,
            String objective, Instant now) {
        this.createdAt = now;
        update(name, category, priority, status, objective, now);
    }

    void update(String name, ProjectCategory category, Priority priority, ProjectStatus status,
            String objective, Instant now) {
        this.name = name;
        this.category = category;
        this.priority = priority;
        this.status = status;
        this.objective = objective;
        this.updatedAt = now;
    }

    void archive(Instant now) {
        if (status != ProjectStatus.ARCHIVED) {
            status = ProjectStatus.ARCHIVED;
            updatedAt = now;
        }
    }

    Long getId() {
        return id;
    }

    String getName() {
        return name;
    }

    ProjectCategory getCategory() {
        return category;
    }

    Priority getPriority() {
        return priority;
    }

    ProjectStatus getStatus() {
        return status;
    }

    String getObjective() {
        return objective;
    }

    Instant getCreatedAt() {
        return createdAt;
    }

    Instant getUpdatedAt() {
        return updatedAt;
    }
}
