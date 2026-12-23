package dev.paios.common;

import java.time.LocalDate;

/** The days a history covers, both ends included. */
public record DateRange(LocalDate first, LocalDate last) {

    /** Without dates, the 30 days up to today. At most 366 days. */
    public static DateRange of(LocalDate from, LocalDate to, LocalDate today) {
        LocalDate last = to == null ? today : to;
        LocalDate first = from == null ? last.minusDays(29) : from;
        requireReasonable(last);
        requireReasonable(first);
        if (first.isAfter(last)) {
            throw new InvalidFieldException("from", "must not be after to");
        }
        if (first.isBefore(last.minusDays(365))) {
            throw new InvalidFieldException("from", "must be within 366 days of to");
        }
        return new DateRange(first, last);
    }

    private static void requireReasonable(LocalDate date) {
        if (!ReasonableDate.Validator.isReasonable(date)) {
            throw new InvalidFieldException("date", "must be between 2000-01-01 and 2099-12-31");
        }
    }
}
