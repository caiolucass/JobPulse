package br.com.radar.notification.domain;

/** Falha de envio sem conteúdo: número, código e resposta do provedor nunca entram aqui. */
public class WhatsAppDeliveryException extends RuntimeException {

    public enum Reason { NOT_CONFIGURED, UNAVAILABLE }

    private final Reason reason;

    public WhatsAppDeliveryException(Reason reason) {
        super("WhatsApp não enviado: " + reason);
        this.reason = reason;
    }

    public Reason reason() {
        return reason;
    }
}
