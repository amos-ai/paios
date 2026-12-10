package dev.paios.task;

import static java.util.Comparator.comparing;
import static java.util.Comparator.nullsLast;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;

/** Each order has a fixed direction and ends on id, so results never shuffle. */
public enum TaskSort {
    DUE_DATE(byDueDate().thenComparing(Task::getPriority).thenComparing(Task::getId)),
    PRIORITY(comparing(Task::getPriority).thenComparing(byDueDate()).thenComparing(Task::getId)),
    NEWEST(comparing(Task::getCreatedAt).thenComparing(Task::getId).reversed()),
    TITLE(comparing(Task::getTitle, String.CASE_INSENSITIVE_ORDER).thenComparing(Task::getId)),
    COMPLETED(comparing(Task::getCompletedAt, nullsLast(Comparator.<Instant>reverseOrder()))
            .thenComparing(Task::getId));

    private final Comparator<Task> order;

    TaskSort(Comparator<Task> order) {
        this.order = order;
    }

    Comparator<Task> order() {
        return order;
    }

    /** Soonest first, tasks without a date last. */
    private static Comparator<Task> byDueDate() {
        return comparing(Task::getDueDate, nullsLast(Comparator.<LocalDate>naturalOrder()));
    }
}
