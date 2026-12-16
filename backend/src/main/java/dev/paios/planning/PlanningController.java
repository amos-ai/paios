package dev.paios.planning;

import java.time.LocalDate;
import java.util.List;

import dev.paios.planning.dto.AchievedRequest;
import dev.paios.planning.dto.AddTaskRequest;
import dev.paios.planning.dto.DayResponse;
import dev.paios.planning.dto.DaySummary;
import dev.paios.planning.dto.PlanRequest;
import dev.paios.planning.dto.ReviewRequest;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Dates in the path are YYYY-MM-DD. Without the explicit format, parsing would depend on the locale. */
@RestController
@RequestMapping("/api/days")
class PlanningController {

    private final PlanningService service;

    PlanningController(PlanningService service) {
        this.service = service;
    }

    @GetMapping
    List<DaySummary> history(@RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate to) {
        return service.history(from, to);
    }

    @GetMapping("/today")
    DayResponse today() {
        return service.today();
    }

    @GetMapping("/{date}")
    DayResponse get(@PathVariable @DateTimeFormat(iso = ISO.DATE) LocalDate date) {
        return service.get(date);
    }

    @PutMapping("/{date}/plan")
    DayResponse savePlan(@PathVariable @DateTimeFormat(iso = ISO.DATE) LocalDate date,
            @Valid @RequestBody PlanRequest request) {
        return service.savePlan(date, request);
    }

    @PostMapping("/{date}/tasks")
    DayResponse addTask(@PathVariable @DateTimeFormat(iso = ISO.DATE) LocalDate date,
            @Valid @RequestBody AddTaskRequest request) {
        return service.addTask(date, request.taskId());
    }

    @PutMapping("/{date}/review")
    DayResponse saveReview(@PathVariable @DateTimeFormat(iso = ISO.DATE) LocalDate date,
            @Valid @RequestBody ReviewRequest request) {
        return service.saveReview(date, request);
    }

    @PutMapping("/{date}/outcomes/{position}")
    DayResponse setAchieved(@PathVariable @DateTimeFormat(iso = ISO.DATE) LocalDate date,
            @PathVariable int position, @Valid @RequestBody AchievedRequest request) {
        return service.setAchieved(date, position, request.achieved());
    }
}
