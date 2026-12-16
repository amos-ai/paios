package dev.paios.dashboard;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import dev.paios.common.InvalidFieldException;
import dev.paios.common.ReasonableDate;
import dev.paios.dashboard.dto.DashboardResponse;
import dev.paios.dashboard.dto.FocusItem;
import dev.paios.dashboard.dto.FocusResponse;
import dev.paios.planning.PlanningService;
import dev.paios.planning.dto.DayResponse;
import dev.paios.priority.FocusPolicy;
import dev.paios.project.ProjectCategory;
import dev.paios.project.ProjectService;
import dev.paios.project.ProjectStatus;
import dev.paios.project.dto.ProjectResponse;
import dev.paios.task.TaskService;
import dev.paios.task.TaskSort;
import dev.paios.task.TaskStatus;
import dev.paios.task.dto.TaskResponse;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Puts tasks, projects and the day's plan together. Reads only: nothing here changes anything. */
@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final TaskService tasks;
    private final ProjectService projects;
    private final PlanningService planning;
    private final Clock clock;

    DashboardService(TaskService tasks, ProjectService projects, PlanningService planning, Clock clock) {
        this.tasks = tasks;
        this.projects = projects;
        this.planning = planning;
        this.clock = clock;
    }

    public DashboardResponse dashboard() {
        LocalDate today = LocalDate.now(clock);
        List<TaskResponse> open = openTasks();
        Map<Long, ProjectResponse> byId = projectsById();
        DayResponse day = planning.get(today);

        List<TaskResponse> trading = open.stream().filter(task -> isTrading(task, byId)).toList();
        List<TaskResponse> others = open.stream().filter(task -> !isTrading(task, byId)).toList();
        var attention = new DashboardResponse.Attention(
                others.stream().filter(task -> isUrgent(task) && task.status() != TaskStatus.BLOCKED).toList(),
                others.stream().filter(task -> task.status() == TaskStatus.BLOCKED).toList(),
                trading);
        List<DashboardResponse.AreaCount> areas = Arrays.stream(ProjectCategory.values())
                .map(category -> {
                    List<TaskResponse> in = open.stream()
                            .filter(task -> byId.get(task.projectId()).category() == category)
                            .toList();
                    return new DashboardResponse.AreaCount(category, in.size(),
                            (int) in.stream().filter(DashboardService::isUrgent).count());
                })
                .toList();
        int inactive = (int) others.stream().filter(task -> task.projectStatus() != ProjectStatus.ACTIVE).count();
        var plan = new DashboardResponse.PlanSummary(day.planned(), day.completed(), day.outcomes().size(),
                (int) day.outcomes().stream().filter(DayResponse.Outcome::achieved).count());

        return new DashboardResponse(today, focusItems(today, open, byId, day), plan, attention, areas,
                new DashboardResponse.NotConsidered(inactive));
    }

    /** Recommendations for today or a later day, such as tomorrow while planning it. */
    public FocusResponse focus(LocalDate date) {
        LocalDate today = LocalDate.now(clock);
        LocalDate wanted = date == null ? today : date;
        if (wanted.isBefore(today) || !ReasonableDate.Validator.isReasonable(wanted)) {
            throw new InvalidFieldException("date", "must be today or later");
        }
        return new FocusResponse(wanted, focusItems(wanted, openTasks(), projectsById(), planning.get(wanted)));
    }

    private List<FocusItem> focusItems(LocalDate date, List<TaskResponse> open, Map<Long, ProjectResponse> byId,
            DayResponse day) {
        Map<Long, TaskResponse> tasksById = open.stream()
                .collect(Collectors.toMap(TaskResponse::id, Function.identity()));
        Set<Long> planned = day.tasks().stream()
                .map(DayResponse.Item::taskId)
                .filter(id -> id != null)
                .collect(Collectors.toSet());
        List<FocusPolicy.Pick> picks = FocusPolicy.choose(open.stream()
                .map(task -> candidate(task, byId.get(task.projectId())))
                .toList(), date);
        return IntStream.range(0, picks.size())
                .mapToObj(index -> {
                    FocusPolicy.Pick pick = picks.get(index);
                    TaskResponse task = tasksById.get(pick.task().id());
                    LocalDate due = task.dueDate();
                    var facts = new FocusItem.Facts(pick.task().area(), pick.task().projectPriority(),
                            due != null && due.isBefore(date) ? ChronoUnit.DAYS.between(due, date) : 0,
                            date.equals(due));
                    return new FocusItem(index + 1, pick.rule(), task, facts, planned.contains(task.id()));
                })
                .toList();
    }

    /** Not done, soonest due first. Tasks of archived projects are already left out. */
    private List<TaskResponse> openTasks() {
        return tasks.list(null, null, null, TaskSort.DUE_DATE);
    }

    private Map<Long, ProjectResponse> projectsById() {
        return projects.listAll().stream()
                .collect(Collectors.toMap(ProjectResponse::id, Function.identity()));
    }

    private static FocusPolicy.Candidate candidate(TaskResponse task, ProjectResponse project) {
        return new FocusPolicy.Candidate(task.id(), project.category(), project.status(), project.priority(),
                task.priority(), task.status(), task.dueDate());
    }

    private static boolean isTrading(TaskResponse task, Map<Long, ProjectResponse> byId) {
        return byId.get(task.projectId()).category() == ProjectCategory.TRADING;
    }

    private static boolean isUrgent(TaskResponse task) {
        return task.overdue() || task.dueToday();
    }
}
