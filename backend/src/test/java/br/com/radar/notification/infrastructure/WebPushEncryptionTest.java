package br.com.radar.notification.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.radar.notification.domain.PushSubscription;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.spec.ECPrivateKeySpec;
import java.util.Base64;
import org.junit.jupiter.api.Test;

/** Valores do exemplo da RFC 8291, seção 5. */
class WebPushEncryptionTest {

    private static final byte[] RECEIVER = decode("BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4");
    private static final byte[] AUTH = decode("BTBZMqHH6r4Tts7J_aSIgg");
    private static final byte[] MESSAGE = "When I grow up, I want to be a watermelon".getBytes(StandardCharsets.UTF_8);

    @Test
    void matchesTheStandardExample() throws Exception {
        var privateKey = KeyFactory.getInstance("EC").generatePrivate(
                new ECPrivateKeySpec(new BigInteger(1, decode("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw")), P256.parameters()));
        var publicKey = P256.decode(decode("BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8"));
        byte[] encrypted = WebPushEncryption.encrypt(MESSAGE, subscription(RECEIVER), new KeyPair(publicKey, privateKey), decode("DGv6ra1nlYgDCS1FRnbzlw"));
        assertThat(Base64.getUrlEncoder().withoutPadding().encodeToString(encrypted)).isEqualTo(
                "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
    }

    @Test
    void refusesKeyOutsideTheCurve() {
        byte[] forged = RECEIVER.clone();
        forged[40] ^= 1;
        assertThatThrownBy(() -> WebPushEncryption.encrypt(MESSAGE, subscription(forged))).isInstanceOf(GeneralSecurityException.class);
    }

    private static PushSubscription subscription(byte[] publicKey) {
        return new PushSubscription("https://fcm.googleapis.com/fcm/send/x", publicKey, AUTH);
    }

    private static byte[] decode(String text) {
        return Base64.getUrlDecoder().decode(text);
    }
}
