package br.com.radar.shared.cache;

import br.com.radar.shared.security.Encryptor;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.RedisSerializer;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** JSON cifrado no Redis. A chave entra na cifra: um valor não vale se for copiado para outra. */
@Component
class RedisCacheStore implements CacheStore {

    private static final Logger log = LoggerFactory.getLogger(RedisCacheStore.class);
    private static final String PREFIX = "radar:cache:";
    private static final int JITTER_PERCENT = 10;

    private final RedisTemplate<String, byte[]> redis = new RedisTemplate<>();
    private final Encryptor encryptor;
    private final JsonMapper json;

    RedisCacheStore(RedisConnectionFactory connections, Encryptor encryptor, JsonMapper json) {
        redis.setConnectionFactory(connections);
        redis.setKeySerializer(RedisSerializer.string());
        redis.setValueSerializer(RedisSerializer.byteArray());
        redis.afterPropertiesSet();
        this.encryptor = encryptor;
        this.json = json;
    }

    @Override
    public <T> Optional<T> find(String key, Class<T> type) {
        try {
            return Optional.ofNullable(redis.opsForValue().get(PREFIX + key))
                    .map(content -> json.readValue(encryptor.decrypt(content, PREFIX + key), type));
        } catch (RuntimeException e) {
            logFailure(e);
            return Optional.empty();
        }
    }

    @Override
    public void fill(String key, Object value, Duration timeToLive) {
        try {
            redis.opsForValue().setIfAbsent(PREFIX + key, serialize(key, value), withJitter(timeToLive));
        } catch (RuntimeException e) {
            logFailure(e);
        }
    }

    @Override
    public void put(String key, Object value, Duration timeToLive) {
        redis.opsForValue().set(PREFIX + key, serialize(key, value), withJitter(timeToLive));
    }

    private byte[] serialize(String key, Object value) {
        return encryptor.encrypt(json.writeValueAsString(value).getBytes(StandardCharsets.UTF_8), PREFIX + key);
    }

    /** Validades um pouco diferentes: itens criados juntos não vencem todos no mesmo instante. */
    private static Duration withJitter(Duration timeToLive) {
        long spread = timeToLive.toMillis() * JITTER_PERCENT / 100;
        return timeToLive.minusMillis(ThreadLocalRandom.current().nextLong(spread + 1));
    }

    private static void logFailure(RuntimeException e) {
        log.warn("Cache indisponível: {}", e.getClass().getName());
    }
}
