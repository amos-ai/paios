package dev.paios.task;

import java.net.URI;
import java.util.List;

import dev.paios.project.Priority;
import dev.paios.task.dto.TaskRequest;
import dev.paios.task.dto.TaskResponse;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tasks")
class TaskController {

    private final TaskService service;

    TaskController(TaskService service) {
        this.service = service;
    }

    @GetMapping
    List<TaskResponse> list(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) List<TaskStatus> status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(defaultValue = "DUE_DATE") TaskSort sort) {
        return service.list(projectId, status, priority, sort);
    }

    @PostMapping
    ResponseEntity<TaskResponse> create(@Valid @RequestBody TaskRequest request) {
        TaskResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/tasks/" + created.id())).body(created);
    }

    @GetMapping("/{id}")
    TaskResponse get(@PathVariable long id) {
        return service.get(id);
    }
}
