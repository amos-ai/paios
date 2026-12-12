package dev.paios.planning;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import dev.paios.common.ConflictException;
import dev.paios.common.InvalidFieldException;
import dev.paios.common.ReasonableDate;
import dev.paios.common.ResourceNotFoundException;
import dev.paios.planning.dto.DayResponse;
import dev.paios.planning.dto.DaySummary;
import dev.paios.planning.dto.PlanRequest;
import dev.paios.planning.dto.ReviewRequest;
import dev.paios.project.ProjectStatus;
import dev.paios.task.TaskDeleted;
import dev.paios.task.TaskService;
import dev.paios.task.TaskStatus;
import dev.paios.task.dto.TaskResponse;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Daily plans and reviews. Tasks stay owned by the task module and are reached through its service. */
@Service
@Transactional(readOnly = true)
public class PlanningService {

    private final DailyRecordRepository records;
    private final PlannedTaskRepository planned;
    private final TaskService tasks;
    private final Clock clock;

    PlanningService(DailyRecordRepository records, PlannedTaskRepository planned, TaskService tasks, Clock clock) {
        this.records = records;
        this.planned = planned;
        this.tasks = tasks;
        this.clock = clock;
    }

    public DayResponse today() {
        return get(currentDate());
    }

    public DayResponse get(LocalDate date) {
        requireReasonable(date);
        DailyRecord record = records.findById(date).orElse(null);
        List<PlannedTask> rows = planned.findByRecordDateOrderByPositionAscIdAsc(date);
        return toResponse(date, record, rows, tasksOf(rows));
    }

    /**
     * Summaries of the days that hold something, newest first. By default the 30 days up to today.
     * A fixed number of queries, however long the range.
     */
    public List<DaySummary> history(LocalDate from, LocalDate to) {
        LocalDate last = to == null ? currentDate() : to;
        LocalDate first = from == null ? last.minusDays(29) : from;
        requireReasonable(last);
        requireReasonable(first);
        if (first.isAfter(last)) {
            throw new InvalidFieldException("from", "must not be after to");
        }
        if (first.isBefore(last.minusDays(365))) {
            throw new InvalidFieldException("from", "must be within 366 days of to");
        }
        List<PlannedTask> rows = planned.findByRecordDateBetween(first, last);
        Map<Long, TaskResponse> byId = tasksOf(rows);
        Map<LocalDate, List<PlannedTask>> byDate = rows.stream()
                .collect(Collectors.groupingBy(PlannedTask::getRecordDate));
        return records.findByRecordDateBetween(first, last).stream()
                .map(record -> summarise(record, byDate.getOrDefault(record.getRecordDate(), List.of()), byId))
                .filter(day -> day.planned() > 0 || day.outcomesSet() > 0 || day.reviewed())
                .sorted(Comparator.comparing(DaySummary::date).reversed())
                .toList();
    }

    /**
     * Runs inside the deleting transaction. History is kept: completed work, and anything on a past
     * day. Unfinished work planned for today or later is simply dropped from the plan.
     */
    @EventListener
    @Transactional
    public void taskDeleted(TaskDeleted event) {
        LocalDate today = currentDate();
        for (PlannedTask row : planned.findByTaskId(event.id())) {
            if (event.completedAt() != null || row.getRecordDate().isBefore(today)) {
                row.remember(event.title(), event.completedAt());
            } else {
                planned.delete(row);
            }
        }
    }

    /** Only today and later. Existing rows are moved rather than replaced, to keep their history. */
    @Transactional
    public DayResponse savePlan(LocalDate date, PlanRequest request) {
        requirePlanEditable(date);
        List<Long> wanted = request.taskIds();
        if (new HashSet<>(wanted).size() != wanted.size()) {
            throw new InvalidFieldException("taskIds", "must not list a task twice");
        }
        // Rows of deleted tasks have no task id and are left alone.
        Map<Long, PlannedTask> existing = new LinkedHashMap<>();
        for (PlannedTask row : planned.findByRecordDateOrderByPositionAscIdAsc(date)) {
            if (row.getTaskId() != null) {
                existing.put(row.getTaskId(), row);
            }
        }
        requirePlannable(wanted.stream().filter(id -> !existing.containsKey(id)).toList(), "taskIds");

        findOrCreate(date).setOutcomes(request.outcomes(), now());
        planned.deleteAll(existing.values().stream().filter(row -> !wanted.contains(row.getTaskId())).toList());
        for (int position = 0; position < wanted.size(); position++) {
            PlannedTask row = existing.get(wanted.get(position));
            if (row == null) {
                planned.save(new PlannedTask(date, wanted.get(position), position));
            } else {
                row.moveTo(position);
            }
        }
        return get(date);
    }

    /**
     * Puts one task at the end of a plan and leaves the rest of the day as it is. Adding a task
     * that is already on the plan changes nothing.
     */
    @Transactional
    public DayResponse addTask(LocalDate date, long taskId) {
        requirePlanEditable(date);
        List<PlannedTask> rows = planned.findByRecordDateOrderByPositionAscIdAsc(date);
        if (rows.stream().anyMatch(row -> Long.valueOf(taskId).equals(row.getTaskId()))) {
            return get(date);
        }
        requirePlannable(List.of(taskId), "taskId");
        if (rows.stream().filter(row -> row.getTaskId() != null).count() >= PlanRequest.MAX_TASKS) {
            throw new InvalidFieldException("taskId", "the plan is full");
        }
        findOrCreate(date);
        int position = rows.stream().mapToInt(PlannedTask::getPosition).max().orElse(-1) + 1;
        planned.save(new PlannedTask(date, taskId, position));
        return get(date);
    }

    /** Today and earlier: a day cannot be reviewed before it happens. */
    @Transactional
    public DayResponse saveReview(LocalDate date, ReviewRequest request) {
        requireReviewable(date);
        findOrCreate(date).setReview(request.accomplishments(), request.blockers(), request.lessons(),
                request.unfinishedWork(), request.reflections(), now());
        return get(date);
    }

    @Transactional
    public DayResponse setAchieved(LocalDate date, int position, boolean achieved) {
        requireReviewable(date);
        DailyRecord record = records.findById(date)
                .filter(found -> found.outcome(position) != null)
                .orElseThrow(() -> new ResourceNotFoundException("Outcome", position));
        record.setAchieved(position, achieved, now());
        return get(date);
    }

    private DaySummary summarise(DailyRecord record, List<PlannedTask> rows, Map<Long, TaskResponse> byId) {
        int completed = (int) rows.stream()
                .filter(row -> toItem(row, byId.get(row.getTaskId())).completedOnDay())
                .count();
        List<Integer> set = IntStream.rangeClosed(1, DailyRecord.OUTCOMES)
                .filter(position -> record.outcome(position) != null)
                .boxed()
                .toList();
        int achieved = (int) set.stream().filter(record::achieved).count();
        return new DaySummary(record.getRecordDate(), rows.size(), completed, set.size(), achieved,
                record.reviewed());
    }

    /** Only newly added tasks are checked: what is already on a plan stays, whatever has happened to it. */
    private void requirePlannable(List<Long> added, String field) {
        Map<Long, TaskResponse> found = tasks.findByIds(added).stream()
                .collect(Collectors.toMap(TaskResponse::id, Function.identity()));
        for (long id : added) {
            TaskResponse task = found.get(id);
            if (task == null) {
                throw new InvalidFieldException(field, "task " + id + " does not exist");
            }
            if (task.status() == TaskStatus.DONE) {
                throw new InvalidFieldException(field, "\"" + task.title() + "\" is already done");
            }
            if (task.projectStatus() == ProjectStatus.ARCHIVED) {
                throw new InvalidFieldException(field,
                        "\"" + task.title() + "\" belongs to an archived project");
            }
        }
    }

    private DailyRecord findOrCreate(LocalDate date) {
        // Flushed at once: planned task rows are inserted immediately and need the record to exist.
        return records.findById(date).orElseGet(() -> records.saveAndFlush(new DailyRecord(date, now())));
    }

    private Map<Long, TaskResponse> tasksOf(List<PlannedTask> rows) {
        List<Long> ids = rows.stream().map(PlannedTask::getTaskId).filter(id -> id != null).distinct().toList();
        return tasks.findByIds(ids).stream().collect(Collectors.toMap(TaskResponse::id, Function.identity()));
    }

    private DayResponse toResponse(LocalDate date, DailyRecord record, List<PlannedTask> rows,
            Map<Long, TaskResponse> byId) {
        LocalDate today = currentDate();
        List<DayResponse.Item> items = new ArrayList<>();
        for (PlannedTask row : rows) {
            items.add(toItem(row, byId.get(row.getTaskId())));
        }
        List<DayResponse.Outcome> outcomes = record == null ? List.of() : IntStream.rangeClosed(1, DailyRecord.OUTCOMES)
                .filter(position -> record.outcome(position) != null)
                .mapToObj(position -> new DayResponse.Outcome(position, record.outcome(position),
                        record.achieved(position)))
                .toList();
        DayResponse.Review review = record == null
                ? new DayResponse.Review(null, null, null, null, null)
                : new DayResponse.Review(record.getAccomplishments(), record.getBlockers(), record.getLessons(),
                        record.getUnfinishedWork(), record.getReflections());
        int completed = (int) items.stream().filter(DayResponse.Item::completedOnDay).count();
        return new DayResponse(date, today, !date.isBefore(today), !date.isAfter(today), outcomes, items, review,
                items.size(), completed);
    }

    private DayResponse.Item toItem(PlannedTask row, TaskResponse task) {
        if (task == null) {
            return new DayResponse.Item(null, row.getRemovedTitle(), null, null, null, null, null,
                    completedBy(row.getRemovedCompletedAt(), row.getRecordDate()), true);
        }
        return new DayResponse.Item(task.id(), task.title(), task.projectName(), task.projectStatus(),
                task.priority(), task.status(), task.dueDate(),
                completedBy(task.completedAt(), row.getRecordDate()), false);
    }

    /** Done on or before the planned day counts. Done later does not turn that day into a success. */
    private boolean completedBy(Instant completedAt, LocalDate day) {
        return completedAt != null && !LocalDate.ofInstant(completedAt, clock.getZone()).isAfter(day);
    }

    private void requirePlanEditable(LocalDate date) {
        requireReasonable(date);
        if (date.isBefore(currentDate())) {
            throw new ConflictException("Past plans cannot be changed");
        }
    }

    private void requireReviewable(LocalDate date) {
        requireReasonable(date);
        if (date.isAfter(currentDate())) {
            throw new ConflictException("A future day cannot be reviewed yet");
        }
    }

    private static void requireReasonable(LocalDate date) {
        if (!ReasonableDate.Validator.isReasonable(date)) {
            throw new InvalidFieldException("date", "must be between 2000-01-01 and 2099-12-31");
        }
    }

    private LocalDate currentDate() {
        return LocalDate.now(clock);
    }

    private Instant now() {
        return Instant.now(clock).truncatedTo(ChronoUnit.MICROS);
    }
}
