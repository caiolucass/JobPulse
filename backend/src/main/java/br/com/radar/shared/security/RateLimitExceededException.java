package br.com.radar.shared.security;

public class RateLimitExceededException extends RuntimeException {

    public static final String CODE = "limit_exceeded";

    public RateLimitExceededException() {
        super(CODE, null, false, false);
    }
}
