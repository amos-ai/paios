package dev.paios.task;

import java.time.Instant;

/**
 * Published just before a task is deleted, in the same transaction, so that other modules can keep
 * what they need. The task module does not know who listens.
 */
public record TaskDeleted(long id, String title, Instant completedAt) {
}
