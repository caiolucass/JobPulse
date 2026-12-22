package br.com.radar.notification.infrastructure;

import br.com.radar.notification.domain.PushSubscription;
import br.com.radar.shared.security.Encryptor;
import java.nio.ByteBuffer;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.interfaces.ECPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Arrays;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Cria as chaves no primeiro uso e as guarda cifradas: nada a configurar, e todas as instâncias usam as mesmas. */
@Component
class ServerIdentityStore {

    private static final String NAME = "vapid";

    private final JdbcClient jdbc;
    private final Encryptor encryptor;
    private volatile ServerIdentity cached;

    ServerIdentityStore(JdbcClient jdbc, Encryptor encryptor) {
        this.jdbc = jdbc;
        this.encryptor = encryptor;
    }

    ServerIdentity get() {
        if (cached == null) {
            try {
                cached = load();
            } catch (GeneralSecurityException e) {
                throw new IllegalStateException("Falha nas chaves de push", e);
            }
        }
        return cached;
    }

    private ServerIdentity load() throws GeneralSecurityException {
        var stored = jdbc.sql("select content from server_key where name = :name").param("name", NAME).query(byte[].class).optional();
        if (stored.isPresent()) {
            return read(stored.get());
        }
        // Se duas instâncias criarem ao mesmo tempo, vale a que gravou primeiro.
        jdbc.sql("insert into server_key (name, content) values (:name, :content) on conflict (name) do nothing")
                .param("name", NAME).param("content", create()).update();
        return read(jdbc.sql("select content from server_key where name = :name").param("name", NAME).query(byte[].class).single());
    }

    private byte[] create() throws GeneralSecurityException {
        KeyPair pair = P256.generate();
        byte[] publicKey = P256.encode((ECPublicKey) pair.getPublic());
        byte[] privateKey = pair.getPrivate().getEncoded();
        return encryptor.encrypt(ByteBuffer.allocate(publicKey.length + privateKey.length).put(publicKey).put(privateKey).array(), NAME);
    }

    private ServerIdentity read(byte[] stored) throws GeneralSecurityException {
        byte[] plain = encryptor.decrypt(stored, NAME);
        byte[] privateKey = Arrays.copyOfRange(plain, PushSubscription.PUBLIC_KEY_BYTES, plain.length);
        return new ServerIdentity(Arrays.copyOf(plain, PushSubscription.PUBLIC_KEY_BYTES),
                KeyFactory.getInstance("EC").generatePrivate(new PKCS8EncodedKeySpec(privateKey)));
    }
}
