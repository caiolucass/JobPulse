package br.com.radar.shared.security;

public class RateLimitExceededException extends RuntimeException {

    public RateLimitExceededException() {
        super("limit_exceeded", null, false, false);
    }
}
