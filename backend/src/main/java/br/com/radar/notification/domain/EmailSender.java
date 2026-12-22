package br.com.radar.notification.domain;

public interface EmailSender {

    boolean isConfigured();

    /** @throws EmailDeliveryException quando o serviço não aceita a mensagem */
    void send(Email email);
}
