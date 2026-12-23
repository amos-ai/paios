package dev.paios.common;

/** An optional feature is not set up, or its settings are refused. Becomes a 503. */
public class NotConfiguredException extends RuntimeException {

    public NotConfiguredException(String message, Throwable cause) {
        super(message, cause);
    }
}
