package br.com.radar.notification.infrastructure;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.PrivateKey;
import java.security.Signature;
import java.time.Instant;
import java.util.Base64;

/** Identifica este servidor nos serviços de push (VAPID, RFC 8292). */
record ServerIdentity(byte[] publicKey, PrivateKey privateKey) {

    private static final Base64.Encoder BASE64 = Base64.getUrlEncoder().withoutPadding();

    /** audience: origem do serviço de push. contact: endereço do site, para o serviço saber quem envia. */
    String authorization(String audience, String contact, Instant expiresAt) throws GeneralSecurityException {
        String claims = "{\"aud\":\"" + audience + "\",\"exp\":" + expiresAt.getEpochSecond() + ",\"sub\":\"" + contact + "\"}";
        String content = encode("{\"typ\":\"JWT\",\"alg\":\"ES256\"}") + "." + encode(claims);
        Signature signature = Signature.getInstance("SHA256withECDSAinP1363Format");
        signature.initSign(privateKey);
        signature.update(content.getBytes(StandardCharsets.US_ASCII));
        return "vapid t=" + content + "." + BASE64.encodeToString(signature.sign()) + ", k=" + BASE64.encodeToString(publicKey);
    }

    private static String encode(String json) {
        return BASE64.encodeToString(json.getBytes(StandardCharsets.UTF_8));
    }
}
