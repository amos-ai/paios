package dev.paios.project;

/**
 * Published just before a project is deleted, in the same transaction. A listener that still needs
 * the project throws to stop the deletion. The project module does not know who listens.
 */
public record ProjectDeleted(long id) {
}
