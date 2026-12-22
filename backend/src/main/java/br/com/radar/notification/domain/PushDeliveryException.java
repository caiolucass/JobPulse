package br.com.radar.notification.domain;

public class PushDeliveryException extends RuntimeException {

    public PushDeliveryException() {
        super("Push não entregue a nenhum aparelho");
    }
}
