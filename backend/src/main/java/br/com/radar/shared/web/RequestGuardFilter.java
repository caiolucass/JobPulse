package br.com.radar.shared.web;

import br.com.radar.shared.config.AppProperties;
import br.com.radar.shared.security.RateLimitExceededException;
import br.com.radar.shared.security.RateLimiter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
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
        // Sem Content-Length (chunked), o teto vale contando a leitura: corpo sem fim não enche a memória.
        boolean unknownLength = request.getContentLengthLong() < 0 && List.of("POST", "PUT", "PATCH", "DELETE").contains(request.getMethod());
        chain.doFilter(unknownLength ? new LimitedRequest(request) : request, response);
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

    /** Corpo maior que o teto, descoberto durante a leitura. Vira 413 genérico no tratador de erros. */
    static final class BodyTooLargeException extends IOException {
    }

    private static final class LimitedRequest extends HttpServletRequestWrapper {

        private ServletInputStream stream;
        private BufferedReader reader;

        LimitedRequest(HttpServletRequest request) {
            super(request);
        }

        @Override
        public ServletInputStream getInputStream() throws IOException {
            if (reader != null) {
                throw new IllegalStateException("getReader já foi chamado");
            }
            if (stream == null) {
                stream = new LimitedStream(super.getInputStream());
            }
            return stream;
        }

        @Override
        public BufferedReader getReader() throws IOException {
            if (reader == null) {
                String encoding = getCharacterEncoding();
                reader = new BufferedReader(new InputStreamReader(getInputStream(), encoding == null ? StandardCharsets.UTF_8 : java.nio.charset.Charset.forName(encoding)));
            }
            return reader;
        }
    }

    private static final class LimitedStream extends ServletInputStream {

        private final ServletInputStream source;
        private long read;
        private boolean finished;

        LimitedStream(ServletInputStream source) {
            this.source = source;
        }

        private int counted(int size) throws IOException {
            if (size < 0) {
                finished = true;
                return size;
            }
            read += size;
            if (read > MAX_BODY_BYTES) {
                throw new BodyTooLargeException();
            }
            return size;
        }

        @Override
        public int read() throws IOException {
            int value = source.read();
            counted(value < 0 ? -1 : 1);
            return value;
        }

        @Override
        public int read(byte[] bytes, int offset, int length) throws IOException {
            return counted(source.read(bytes, offset, length));
        }

        @Override
        public boolean isFinished() {
            return finished;
        }

        @Override
        public boolean isReady() {
            return true;
        }

        @Override
        public void setReadListener(ReadListener listener) {
            throw new IllegalStateException("Leitura assíncrona não é usada");
        }
    }
}
