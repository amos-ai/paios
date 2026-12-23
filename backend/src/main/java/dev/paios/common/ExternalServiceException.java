package dev.paios.common;

/** A service outside PAIOS failed or gave an unusable answer. Becomes a 502, so the message must be safe to show. */
public class ExternalServiceException extends RuntimeException {

    public ExternalServiceException(String message, Throwable cause) {
        super(message, cause);
    }
}
