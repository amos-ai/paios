package dev.paios.common;

/** One of our own limits is used up. Becomes a 429. */
public class LimitReachedException extends RuntimeException {

    public LimitReachedException(String message) {
        super(message);
    }
}
