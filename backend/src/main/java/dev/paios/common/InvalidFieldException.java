package dev.paios.common;

/** A request field that is well formed but not acceptable, found by a service. Becomes a 400. */
public class InvalidFieldException extends RuntimeException {

    private final String field;

    public InvalidFieldException(String field, String message) {
        super(message);
        this.field = field;
    }

    public String field() {
        return field;
    }
}
