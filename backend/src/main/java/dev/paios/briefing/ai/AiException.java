package dev.paios.briefing.ai;

import java.time.Duration;

/** Why there is no usable reply. The message is safe to show: it never holds the provider's own words. */
public class AiException extends RuntimeException {

    public enum Kind {
        /** There is no key. */
        NOT_CONFIGURED(false),
        /** The key, credit, model or settings were refused. */
        REJECTED(false),
        RATE_LIMITED(false),
        TIMEOUT(false),
        /** An outage, or no connection. */
        UNAVAILABLE(true),
        /** The answer was cut off. The same request would be cut off again. */
        INCOMPLETE(false),
        /** The model or the provider would not answer. */
        REFUSED(false),
        /** There is an answer, but not one that can be used. */
        INVALID(true);

        private final boolean worthRetrying;

        Kind(boolean worthRetrying) {
            this.worthRetrying = worthRetrying;
        }

        public boolean worthRetrying() {
            return worthRetrying;
        }
    }

    private final Kind kind;
    private final Duration retryAfter;

    public AiException(Kind kind, String message) {
        this(kind, message, null, null);
    }

    public AiException(Kind kind, String message, Duration retryAfter, Throwable cause) {
        super(message, cause);
        this.kind = kind;
        this.retryAfter = retryAfter;
    }

    public Kind kind() {
        return kind;
    }

    /** How long the provider asks us to wait, or null if it does not say. */
    public Duration retryAfter() {
        return retryAfter;
    }
}
