package br.com.radar.shared.web;

import br.com.radar.shared.config.AppProperties;
import br.com.radar.shared.security.RateLimitExceededException;
import br.com.radar.shared.security.RateLimiter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Primeira barreira: tamanho e quantidade de pedidos, antes de abrir sessão ou banco. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class RequestGuardFilter extends OncePerRequestFilter {

    private static final long MAX_BODY_BYTES = 4_500_000;
    private static final Duration WINDOW = Duration.ofMinutes(5);
    private static final int OPEN_ROUTES_SHARE = 15;
    /** Rotas que não exigem sessão: limite mais apertado. */
    private static final List<String> OPEN_ROUTES = List.of("/api/login", "/api/callback", "/api/unsubscribe", "/api/cron", "/api/health");

    private final RateLimiter rateLimiter;
    private final int requestsPerAddress;

    RequestGuardFilter(RateLimiter rateLimiter, AppProperties properties) {
        this.rateLimiter = rateLimiter;
        this.requestsPerAddress = properties.requestsPerAddress();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
        if (request.getContentLengthLong() > MAX_BODY_BYTES) {
            ErrorBody.write(response, 413, "body_too_large");
            return;
        }
        try {
            countRequest(request);
        } catch (RateLimitExceededException e) {
            response.setHeader("Retry-After", String.valueOf(WINDOW.toSeconds()));
            ErrorBody.write(response, 429, RateLimitExceededException.CODE);
            return;
        }
        chain.doFilter(request, response);
    }

    private void countRequest(HttpServletRequest request) {
        String address = anonymousAddress(request);
        rateLimiter.consume("address:" + address, requestsPerAddress, WINDOW);
        if (OPEN_ROUTES.stream().anyMatch(request.getRequestURI()::startsWith)) {
            rateLimiter.consume("open:" + address, requestsPerAddress / OPEN_ROUTES_SHARE, WINDOW);
        }
    }

    /** A Vercel preenche x-real-ip e descarta o que o visitante mandar. Só um resumo do endereço é guardado. */
    private static String anonymousAddress(HttpServletRequest request) {
        String realIp = request.getHeader("x-real-ip");
        String address = realIp == null ? request.getRemoteAddr() : realIp;
        return UUID.nameUUIDFromBytes(address.getBytes(StandardCharsets.UTF_8)).toString();
    }
}
