package dev.paios.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.http.ProblemDetail;
import org.springframework.transaction.CannotCreateTransactionException;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void notFoundBecomes404() {
        ProblemDetail problem = handler.handleNotFound(new ResourceNotFoundException("Project", 7));

        assertThat(problem.getStatus()).isEqualTo(404);
        assertThat(problem.getDetail()).isEqualTo("Project 7 was not found");
    }

    @Test
    void aMissingDatabaseBecomes503WithoutDetails() {
        ProblemDetail problem = handler.handleDatabaseDown(new CannotCreateTransactionException("jdbc password=secret"));

        assertThat(problem.getStatus()).isEqualTo(503);
        assertThat(problem.getDetail()).isEqualTo("The database cannot be reached. Check that PostgreSQL is running");
    }

    @Test
    void unexpectedErrorsDoNotLeakDetails() {
        ProblemDetail problem = handler.handleUnexpected(new IllegalStateException("jdbc password=secret"));

        assertThat(problem.getStatus()).isEqualTo(500);
        assertThat(problem.getDetail()).isEqualTo("Unexpected error");
    }
}
