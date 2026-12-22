package br.com.radar.shared.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.serializer.JdkSerializationRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializer;

/** O GCM recusa bytes alterados antes de o Java tentar ler: quem escrever no Redis não executa nada aqui. */
public class EncryptedRedisSerializer implements RedisSerializer<Object> {

    private static final Logger log = LoggerFactory.getLogger(EncryptedRedisSerializer.class);

    private final JdkSerializationRedisSerializer java = new JdkSerializationRedisSerializer(getClass().getClassLoader());
    private final Encryptor encryptor;
    private final String context;

    public EncryptedRedisSerializer(Encryptor encryptor, String context) {
        this.encryptor = encryptor;
        this.context = context;
    }

    @Override
    public byte[] serialize(Object value) {
        return value == null ? new byte[0] : encryptor.encrypt(java.serialize(value), context);
    }

    @Override
    public Object deserialize(byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            return null;
        }
        try {
            return java.deserialize(encryptor.decrypt(bytes, context));
        } catch (RuntimeException e) {
            // Versão antiga, chave trocada ou dado mexido: a pessoa entra de novo, em vez de ver erro.
            log.warn("Item do Redis descartado ({})", context);
            return null;
        }
    }
}
