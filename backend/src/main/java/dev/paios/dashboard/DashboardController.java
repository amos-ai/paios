package dev.paios.dashboard;

import java.time.LocalDate;

import dev.paios.dashboard.dto.DashboardResponse;
import dev.paios.dashboard.dto.FocusResponse;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
class DashboardController {

    private final DashboardService service;

    DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping("/dashboard")
    DashboardResponse dashboard() {
        return service.dashboard();
    }

    @GetMapping("/focus")
    FocusResponse focus(@RequestParam(required = false) @DateTimeFormat(iso = ISO.DATE) LocalDate date) {
        return service.focus(date);
    }
}
