package br.com.radar.notification.infrastructure;

import br.com.radar.notification.domain.PushSubscription;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.SecureRandom;
import java.security.interfaces.ECPublicKey;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/** Cifra uma mensagem para um aparelho (RFC 8291). O serviço de push entrega sem conseguir ler. */
final class WebPushEncryption {

    private static final int SALT_BYTES = 16;
    private static final int RECORD_SIZE = 4096;
    private static final byte LAST_RECORD = 2;
    private static final SecureRandom RANDOM = new SecureRandom();

    private WebPushEncryption() {}

    static byte[] encrypt(byte[] message, PushSubscription subscription) throws GeneralSecurityException {
        byte[] salt = new byte[SALT_BYTES];
        RANDOM.nextBytes(salt);
        return encrypt(message, subscription, P256.generate(), salt);
    }

    static byte[] encrypt(byte[] message, PushSubscription subscription, KeyPair sender, byte[] salt) throws GeneralSecurityException {
        byte[] senderKey = P256.encode((ECPublicKey) sender.getPublic());
        byte[] shared = P256.agree(sender.getPrivate(), P256.decode(subscription.publicKey()));
        byte[] keyInfo = concat(ascii("WebPush: info\0"), subscription.publicKey(), senderKey);
        byte[] secret = derive(subscription.authSecret(), shared, keyInfo, 32);
        byte[] key = derive(salt, secret, ascii("Content-Encoding: aes128gcm\0"), 16);
        byte[] nonce = derive(salt, secret, ascii("Content-Encoding: nonce\0"), 12);

        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, nonce));
        byte[] encrypted = cipher.doFinal(concat(message, new byte[] {LAST_RECORD}));
        byte[] header = ByteBuffer.allocate(SALT_BYTES + 5).put(salt).putInt(RECORD_SIZE).put((byte) senderKey.length).array();
        return concat(header, senderKey, encrypted);
    }

    /** HKDF-SHA256 de até 32 bytes. */
    private static byte[] derive(byte[] salt, byte[] input, byte[] info, int length) throws GeneralSecurityException {
        return Arrays.copyOf(hmac(hmac(salt, input), concat(info, new byte[] {1})), length);
    }

    private static byte[] hmac(byte[] key, byte[] data) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(data);
    }

    private static byte[] ascii(String text) {
        return text.getBytes(StandardCharsets.US_ASCII);
    }

    private static byte[] concat(byte[]... parts) {
        ByteBuffer joined = ByteBuffer.allocate(Arrays.stream(parts).mapToInt(part -> part.length).sum());
        for (byte[] part : parts) {
            joined.put(part);
        }
        return joined.array();
    }
}
