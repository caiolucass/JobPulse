package br.com.radar.shared.security;

import java.time.Duration;

public interface RateLimiter {

    /** Conta um uso. Acima do limite, lança {@link RateLimitExceededException}. */
    void consume(String name, int limit, Duration window);
}
