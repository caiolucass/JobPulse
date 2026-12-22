package br.com.radar.assistant.domain;

public class TextGenerationException extends RuntimeException {

    public enum Reason { INVALID_KEY, UNKNOWN_MODEL, NO_CREDIT, RATE_LIMITED, EMPTY, UNAVAILABLE }

    private final Reason reason;

    public TextGenerationException(Reason reason) {
        super("A IA não respondeu: " + reason);
        this.reason = reason;
    }

    public Reason reason() {
        return reason;
    }
}
