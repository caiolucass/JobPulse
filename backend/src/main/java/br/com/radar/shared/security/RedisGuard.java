package br.com.radar.shared.security;

import java.time.Duration;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/** Contadores e travas no Redis: valem para todas as instâncias do servidor. */
@Component
class RedisGuard implements RateLimiter, LockManager {

    private final StringRedisTemplate redis;

    RedisGuard(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    public void consume(String name, int limit, Duration window) {
        String key = "radar:limit:" + name;
        // Cria já com validade: se o processo cair no meio, o contador não fica para sempre.
        redis.opsForValue().setIfAbsent(key, "0", window);
        Long used = redis.opsForValue().increment(key);
        if (used != null && used > limit) {
            throw new RateLimitExceededException();
        }
    }

    @Override
    public boolean acquire(String name, Duration duration) {
        return Boolean.TRUE.equals(redis.opsForValue().setIfAbsent(lockKey(name), "1", duration));
    }

    @Override
    public void release(String name) {
        redis.delete(lockKey(name));
    }

    private static String lockKey(String name) {
        return "radar:lock:" + name;
    }
}
