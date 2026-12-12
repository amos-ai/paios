package dev.paios.planning.dto;

import java.time.LocalDate;
import java.util.List;

import dev.paios.project.Priority;
import dev.paios.project.ProjectStatus;
import dev.paios.task.TaskStatus;

/**
 * One day, whether or not anything has been saved for it. today is the server's date,
 * so that the browser never has to decide what day it is.
 */
public record DayResponse(
        LocalDate date,
        LocalDate today,
        boolean planEditable,
        boolean reviewEditable,
        List<Outcome> outcomes,
        List<Item> tasks,
        Review review,
        int planned,
        int completed) {

    /** position is 1 to 3. */
    public record Outcome(int position, String text, boolean achieved) {
    }

    /** A planned task. When removed is true the task was deleted and only its title remains. */
    public record Item(
            Long taskId,
            String title,
            String projectName,
            ProjectStatus projectStatus,
            Priority priority,
            TaskStatus status,
            LocalDate dueDate,
            boolean completedOnDay,
            boolean removed) {
    }

    public record Review(
            String accomplishments,
            String blockers,
            String lessons,
            String unfinishedWork,
            String reflections) {
    }
}
