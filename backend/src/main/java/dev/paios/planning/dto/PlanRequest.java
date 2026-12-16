package dev.paios.planning.dto;

import java.util.List;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * The whole plan of a day. A blank outcome leaves that position empty; task
 * order is plan order.
 */
public record PlanRequest(
        @NotNull @Size(max = 3) List<@Size(max = 200) String> outcomes,
        @NotNull @Size(max = PlanRequest.MAX_TASKS) List<@NotNull Long> taskIds) {

    public static final int MAX_TASKS = 50;

    public PlanRequest {
        outcomes = outcomes == null ? null
                : outcomes.stream()
                        .map(text -> text == null || text.isBlank() ? null : text.strip())
                        .toList();
    }
}
