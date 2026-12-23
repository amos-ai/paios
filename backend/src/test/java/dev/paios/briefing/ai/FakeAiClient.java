package dev.paios.briefing.ai;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** Stands in for the provider in tests. It gives the queued replies in order and remembers what it was asked. */
@Component
@ConditionalOnProperty(name = "paios.ai.provider", havingValue = "fake")
public class FakeAiClient implements AiClient {

    private final Deque<Object> next = new ArrayDeque<>();
    private final List<AiRequest> requests = new ArrayList<>();
    private boolean configured = true;
    private boolean calledInTransaction;

    public void willReply(String text) {
        next.add(new AiReply(text, "fake", "fake-model", 100, 50));
    }

    public void willFail(AiException.Kind kind) {
        next.add(new AiException(kind, "Fake failure: " + kind));
    }

    public void setConfigured(boolean configured) {
        this.configured = configured;
    }

    public List<AiRequest> requests() {
        return List.copyOf(requests);
    }

    /** The application context is shared between tests, so call this before each one. */
    public void reset() {
        next.clear();
        requests.clear();
        configured = true;
        calledInTransaction = false;
    }

    public boolean calledInTransaction() {
        return calledInTransaction;
    }

    @Override
    public boolean configured() {
        return configured;
    }

    @Override
    public AiReply generate(AiRequest request) {
        if (!configured) {
            throw new AiException(AiException.Kind.NOT_CONFIGURED, "The AI is not set up: there is no API key");
        }
        requests.add(request);
        calledInTransaction |= TransactionSynchronizationManager.isActualTransactionActive();
        return switch (next.poll()) {
            case AiReply reply -> reply;
            case AiException failure -> throw failure;
            case null, default -> throw new IllegalStateException("The test did not say what the AI replies");
        };
    }
}
