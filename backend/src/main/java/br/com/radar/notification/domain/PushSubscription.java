package br.com.radar.notification.domain;

/** O endereço de um aparelho e as chaves com que só ele lê a mensagem. */
public record PushSubscription(String endpoint, byte[] publicKey, byte[] authSecret) {

    public static final int PUBLIC_KEY_BYTES = 65;
    public static final int AUTH_SECRET_BYTES = 16;
    private static final int UNCOMPRESSED_POINT = 4;
    private static final int MAX_ENDPOINT = 1000;

    public PushSubscription {
        boolean isValid = endpoint != null && endpoint.length() <= MAX_ENDPOINT
                && publicKey != null && publicKey.length == PUBLIC_KEY_BYTES && publicKey[0] == UNCOMPRESSED_POINT
                && authSecret != null && authSecret.length == AUTH_SECRET_BYTES;
        if (!isValid) {
            throw new IllegalArgumentException("Inscrição de push inválida");
        }
    }
}
