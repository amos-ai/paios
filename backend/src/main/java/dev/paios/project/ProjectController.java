package dev.paios.project;

import java.net.URI;
import java.util.List;

import dev.paios.project.dto.ProjectRequest;
import dev.paios.project.dto.ProjectResponse;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects")
class ProjectController {

    private final ProjectService service;

    ProjectController(ProjectService service) {
        this.service = service;
    }

    @GetMapping
    List<ProjectResponse> list(@RequestParam(required = false) ProjectStatus status) {
        return service.list(status);
    }

    @PostMapping
    ResponseEntity<ProjectResponse> create(@Valid @RequestBody ProjectRequest request) {
        ProjectResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/projects/" + created.id())).body(created);
    }

    @GetMapping("/{id}")
    ProjectResponse get(@PathVariable long id) {
        return service.get(id);
    }

    @PutMapping("/{id}")
    ProjectResponse update(@PathVariable long id, @Valid @RequestBody ProjectRequest request) {
        return service.update(id, request);
    }

    /** PUT, not a bodyless POST, so another website cannot trigger it: PUT needs a CORS preflight. */
    @PutMapping("/{id}/archive")
    ProjectResponse archive(@PathVariable long id) {
        return service.archive(id);
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@PathVariable long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
