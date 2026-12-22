package br.com.radar.shared.security;

import br.com.radar.shared.config.AppProperties;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/** AES-256-GCM: quem copiar o banco ou o Redis não lê nem altera o conteúdo sem a chave. */
@Component
class AesGcmEncryptor implements Encryptor {

    private static final int KEY_BYTES = 32;
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;

    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    AesGcmEncryptor(AppProperties properties) {
        this.key = new SecretKeySpec(decodeKey(properties.dataKey()), "AES");
    }

    @Override
    public byte[] encrypt(byte[] plain, String context) {
        byte[] iv = new byte[IV_BYTES];
        random.nextBytes(iv);
        byte[] encrypted = run(Cipher.ENCRYPT_MODE, iv, context, plain, 0);
        return ByteBuffer.allocate(IV_BYTES + encrypted.length).put(iv).put(encrypted).array();
    }

    @Override
    public byte[] decrypt(byte[] encrypted, String context) {
        if (encrypted.length <= IV_BYTES) {
            throw new IllegalStateException("Conteúdo cifrado incompleto");
        }
        return run(Cipher.DECRYPT_MODE, Arrays.copyOf(encrypted, IV_BYTES), context, encrypted, IV_BYTES);
    }

    private byte[] run(int mode, byte[] iv, String context, byte[] input, int offset) {
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(mode, key, new GCMParameterSpec(TAG_BITS, iv));
            cipher.updateAAD(context.getBytes(StandardCharsets.UTF_8));
            return cipher.doFinal(input, offset, input.length - offset);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Falha ao cifrar ou decifrar", e);
        }
    }

    /** Sem chave válida o servidor não sobe: melhor parado do que gravando currículo aberto. */
    private static byte[] decodeKey(String base64) {
        try {
            byte[] decoded = Base64.getDecoder().decode(base64 == null ? "" : base64.strip());
            if (decoded.length == KEY_BYTES) {
                return decoded;
            }
        } catch (IllegalArgumentException e) {
            // cai na mensagem abaixo
        }
        throw new IllegalStateException("DATA_KEY precisa ter 32 bytes em base64. Gere com: openssl rand -base64 32");
    }
}
