package br.com.radar.notification.domain;

public interface PushSender {

    enum Result { DELIVERED, SUBSCRIPTION_GONE, FAILED }

    /** Chave que o navegador usa para aceitar só as mensagens deste servidor. */
    byte[] publicKey();

    /** Falso para endereço que não é de um serviço de push conhecido. */
    boolean accepts(String endpoint);

    Result send(PushSubscription subscription, PushMessage message);
}
