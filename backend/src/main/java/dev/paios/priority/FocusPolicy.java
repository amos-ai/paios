package dev.paios.priority;

import static dev.paios.priority.SlotRule.FILL;
import static dev.paios.priority.SlotRule.NEXT_IN_AREA;
import static dev.paios.priority.SlotRule.SECONDARY_AREA;
import static dev.paios.priority.SlotRule.TOP_AREA;
import static dev.paios.priority.SlotRule.URGENT_ELSEWHERE;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.function.Predicate;
import java.util.stream.Collectors;

import dev.paios.project.Priority;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectStatus;
import dev.paios.task.TaskStatus;

/** Which tasks matter most. Plain Java on purpose: no Spring, no database, no clock. */
public final class FocusPolicy {

    /** What the policy needs to know about a task. */
    public record Candidate(long id, ProjectCategory area, ProjectStatus projectStatus, Priority projectPriority,
            Priority priority, TaskStatus status, LocalDate dueDate) {

        /** Overdue or due on that day. "Soon" does not count. */
        public boolean urgentOn(LocalDate date) {
            return dueDate != null && !dueDate.isAfter(date);
        }
    }

    /** A recommended task. Its place in the list is its slot. */
    public record Pick(Candidate task, SlotRule rule) {
    }

    public static final int SLOTS = 3;

    private FocusPolicy() {
    }

    /** At most three picks, fewer if there is not enough eligible work. */
    public static List<Pick> choose(Collection<Candidate> tasks, LocalDate date) {
        List<Candidate> waiting = tasks.stream()
                .filter(FocusPolicy::eligible)
                .sorted(ranking(date))
                .collect(Collectors.toCollection(ArrayList::new));
        List<Pick> picks = new ArrayList<>();
        if (waiting.isEmpty()) {
            return picks;
        }

        // Slot 1: the ranking starts with the area, so its head is the best task of the highest area.
        Candidate top = waiting.removeFirst();
        picks.add(new Pick(top, TOP_AREA));

        // Slot 2: something urgent from further down, otherwise more of the top area.
        take(waiting, task -> task.area().compareTo(top.area()) > 0 && task.urgentOn(date))
                .map(task -> new Pick(task, URGENT_ELSEWHERE))
                .or(() -> take(waiting, task -> task.area() == top.area())
                        .map(task -> new Pick(task, NEXT_IN_AREA)))
                .or(() -> take(waiting, task -> true).map(task -> new Pick(task, FILL)))
                .ifPresent(picks::add);

        // Slot 3: reserved, so that the second priority is not starved.
        take(waiting, task -> task.area() == ProjectCategory.WEBSITE_BUSINESS)
                .map(task -> new Pick(task, SECONDARY_AREA))
                .or(() -> take(waiting, task -> true).map(task -> new Pick(task, FILL)))
                .ifPresent(picks::add);
        return picks;
    }

    private static boolean eligible(Candidate task) {
        return (task.status() == TaskStatus.TODO || task.status() == TaskStatus.IN_PROGRESS)
                && task.projectStatus() == ProjectStatus.ACTIVE
                // Trading is a commitment to keep, never something that competes for focus.
                && task.area() != ProjectCategory.TRADING;
    }

    /** Areas and priorities are declared most important first, so their natural order is the rank. */
    private static Comparator<Candidate> ranking(LocalDate date) {
        return Comparator.comparing(Candidate::area)
                .thenComparing((Candidate task) -> !task.urgentOn(date))
                .thenComparing(Candidate::projectPriority)
                .thenComparing(Candidate::priority)
                // Finish what is started.
                .thenComparing((Candidate task) -> task.status() != TaskStatus.IN_PROGRESS)
                .thenComparing(Candidate::dueDate, Comparator.nullsLast(Comparator.<LocalDate>naturalOrder()))
                .thenComparingLong(Candidate::id);
    }

    /** Removes and returns the best waiting task that matches. */
    private static Optional<Candidate> take(List<Candidate> waiting, Predicate<Candidate> wanted) {
        Optional<Candidate> found = waiting.stream().filter(wanted).findFirst();
        found.ifPresent(waiting::remove);
        return found;
    }
}
