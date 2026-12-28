package br.com.radar.shared.security;

import java.time.Duration;
import java.util.List;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.stereotype.Component;

/** Contadores e travas no Redis: valem para todas as instâncias do servidor. */
@Component
class RedisGuard implements RateLimiter, LockManager {

    /**
     * Incrementa e garante validade na mesma operação: contador novo nasce com TTL e contador velho
     * sem TTL (criado por um refund antigo) ganha um, em vez de ficar para sempre.
     */
    private static final RedisScript<Long> CONSUME = RedisScript.of("""
            local used = redis.call('INCR', KEYS[1])
            if redis.call('PTTL', KEYS[1]) < 0 then
              redis.call('PEXPIRE', KEYS[1], ARGV[1])
            end
            return used
            """, Long.class);

    /**
     * Devolve um uso com piso zero e sem criar chave: refund de contador que já expirou (ou que nunca
     * existiu) não pode virar crédito negativo eterno, e o TTL de quem existe é preservado pelo DECR.
     */
    private static final RedisScript<Long> REFUND = RedisScript.of("""
            local current = tonumber(redis.call('GET', KEYS[1]) or '0')
            if current > 0 then
              return redis.call('DECR', KEYS[1])
            end
            return current
            """, Long.class);

    private final StringRedisTemplate redis;

    RedisGuard(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    public void consume(String name, int limit, Duration window) {
        Long used = redis.execute(CONSUME, List.of(limitKey(name)), String.valueOf(window.toMillis()));
        if (used != null && used > limit) {
            throw new RateLimitExceededException();
        }
    }

    @Override
    public void refund(String name) {
        redis.execute(REFUND, List.of(limitKey(name)));
    }

    @Override
    public boolean acquire(String name, Duration duration) {
        return Boolean.TRUE.equals(redis.opsForValue().setIfAbsent(lockKey(name), "1", duration));
    }

    @Override
    public void release(String name) {
        redis.delete(lockKey(name));
    }

    private static String limitKey(String name) {
        return "radar:limit:" + name;
    }

    private static String lockKey(String name) {
        return "radar:lock:" + name;
    }
}
