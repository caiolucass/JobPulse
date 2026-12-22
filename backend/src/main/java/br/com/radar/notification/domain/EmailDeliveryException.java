package br.com.radar.notification.domain;

public class EmailDeliveryException extends RuntimeException {

    public enum Reason { NOT_CONFIGURED, RECIPIENT_REFUSED, UNAVAILABLE }

    private final Reason reason;

    public EmailDeliveryException(Reason reason) {
        super("E-mail não enviado: " + reason);
        this.reason = reason;
    }

    public Reason reason() {
        return reason;
    }
}
