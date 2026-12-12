package dev.paios.dashboard.dto;

import java.time.LocalDate;
import java.util.List;

public record FocusResponse(LocalDate date, List<FocusItem> items) {
}
