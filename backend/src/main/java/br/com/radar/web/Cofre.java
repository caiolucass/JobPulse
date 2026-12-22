package br.com.radar.web;

import br.com.radar.RadarProps;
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

/** AES-256-GCM: quem copiar o banco ou o Redis não lê nem altera o conteúdo sem a chave, que só existe no servidor. */
@Component
public class Cofre {
    private static final int IV = 12, TAG = 128;
    private final SecretKeySpec chave;
    private final SecureRandom sorteio = new SecureRandom();

    Cofre(RadarProps props) {
        byte[] k;
        try {
            k = Base64.getDecoder().decode(props.dadosChave() == null ? "" : props.dadosChave().strip());
        } catch (IllegalArgumentException e) {
            k = new byte[0];
        }
        // Sem chave o servidor não sobe: melhor parado do que gravando currículo aberto.
        if (k.length != 32) throw new IllegalStateException("DADOS_CHAVE precisa ter 32 bytes em base64. Gere com: openssl rand -base64 32");
        chave = new SecretKeySpec(k, "AES");
    }

    /** O lugar entra na conta: um texto cifrado não vale se for movido para outra conta ou outro item. */
    public byte[] fechar(byte[] aberto, String lugar) {
        try {
            byte[] iv = new byte[IV];
            sorteio.nextBytes(iv);
            byte[] c = cifra(Cipher.ENCRYPT_MODE, iv, lugar).doFinal(aberto);
            return ByteBuffer.allocate(IV + c.length).put(iv).put(c).array();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("cofre", e);
        }
    }

    public byte[] abrir(byte[] fechado, String lugar) {
        if (fechado.length <= IV) throw new IllegalStateException("cofre");
        try {
            return cifra(Cipher.DECRYPT_MODE, Arrays.copyOf(fechado, IV), lugar).doFinal(fechado, IV, fechado.length - IV);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("cofre", e);
        }
    }

    private Cipher cifra(int modo, byte[] iv, String lugar) throws GeneralSecurityException {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(modo, chave, new GCMParameterSpec(TAG, iv));
        c.updateAAD(lugar.getBytes(StandardCharsets.UTF_8));
        return c;
    }
}
