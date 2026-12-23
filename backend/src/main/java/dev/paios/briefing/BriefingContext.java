package dev.paios.briefing;

import java.time.LocalDate;
import java.util.List;

/**
 * Exactly what leaves this machine, so every field here is a decision. No descriptions, objectives,
 * outcomes or reviews, and nothing about Trading. It is also stored with the briefing: old rows are
 * read back into it, so add fields rather than renaming them.
 */
record BriefingContext(
        LocalDate date,
        List<Focus> focus,
        List<Other> otherUrgent,
        List<Other> blocked,
        Plan todaysPlan,
        List<Area> openTasksByArea) {

    /** In the order Java chose. whyChosen is a sentence, because the model repeats the words it is given. */
    record Focus(long taskId, String title, String project, String area, String projectPriority, String priority,
            String status, LocalDate dueDate, long daysOverdue, boolean dueToday, boolean inTodaysPlan,
            String whyChosen) {
    }

    /** A task that is not among the focus tasks. It has no id, so it cannot be mistaken for one. */
    record Other(String title, String project, LocalDate dueDate, long daysOverdue) {
    }

    record Plan(int tasksPlanned, int tasksCompleted, int outcomesSet, int outcomesAchieved) {
    }

    record Area(String area, int open, int overdueOrDueToday) {
    }
}
