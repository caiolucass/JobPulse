package br.com.radar.shared.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;

/** Contador no Redis: refund tem piso zero e não cria chave; consume garante TTL. */
class RedisGuardTest {

    private final StringRedisTemplate redis = mock(StringRedisTemplate.class);
    private final RedisGuard guard = new RedisGuard(redis);

    @Test
    @SuppressWarnings("unchecked")
    void refundNeverGoesBelowZeroNorCreatesTheKey() {
        guard.refund("personal-login:abc");

        var script = ArgumentCaptor.forClass(RedisScript.class);
        var keys = ArgumentCaptor.forClass(List.class);
        verify(redis).execute(script.capture(), keys.capture());
        assertThat(keys.getValue()).containsExactly("radar:limit:personal-login:abc");
        // Só decrementa quem existe e está positivo: sem GET positivo, nenhuma chave nasce negativa.
        assertThat(script.getValue().getScriptAsString())
                .contains("tonumber(redis.call('GET', KEYS[1]) or '0')")
                .contains("if current > 0 then");
    }

    @Test
    @SuppressWarnings("unchecked")
    void consumeSetsTtlWhenTheCounterHasNone() {
        when(redis.execute(any(RedisScript.class), anyList(), any())).thenReturn(1L);

        guard.consume("auth-codes:abc", 5, Duration.ofDays(1));

        var script = ArgumentCaptor.forClass(RedisScript.class);
        var keys = ArgumentCaptor.forClass(List.class);
        verify(redis).execute(script.capture(), keys.capture(), any());
        assertThat(keys.getValue()).containsExactly("radar:limit:auth-codes:abc");
        assertThat(script.getValue().getScriptAsString())
                .contains("redis.call('INCR', KEYS[1])")
                .contains("if redis.call('PTTL', KEYS[1]) < 0 then")
                .contains("redis.call('PEXPIRE', KEYS[1], ARGV[1])");
    }

    @Test
    void consumeAboveTheLimitThrows() {
        when(redis.execute(any(RedisScript.class), anyList(), any())).thenReturn(6L);

        assertThatThrownBy(() -> guard.consume("auth-codes:abc", 5, Duration.ofDays(1)))
                .isInstanceOf(RateLimitExceededException.class);
    }
}
