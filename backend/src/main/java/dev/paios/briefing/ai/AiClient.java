package dev.paios.briefing.ai;

/** The only door to an AI provider. Nothing about a provider may show through it. */
public interface AiClient {

    /** Whether there is a key to call the provider with. */
    boolean configured();

    /**
     * One attempt, which can take as long as the configured timeout, so never call it inside a
     * transaction. The text of the reply is unchecked.
     *
     * @throws AiException if there is no usable reply
     */
    AiReply generate(AiRequest request);
}
