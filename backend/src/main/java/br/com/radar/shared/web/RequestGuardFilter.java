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
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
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
    private static final List<String> OPEN_ROUTES = List.of("/api/login", "/api/callback", "/api/unsubscribe", "/api/cron", "/api/health", "/api/access-requests", "/api/auth");

    private final RateLimiter rateLimiter;
    private final int requestsPerAddress;
    private final boolean trustProxyHeaders;
    private final SecretKeySpec addressKey;

    RequestGuardFilter(RateLimiter rateLimiter, AppProperties properties) {
        this.rateLimiter = rateLimiter;
        this.requestsPerAddress = properties.requestsPerAddress();
        this.trustProxyHeaders = properties.trustProxyHeaders();
        this.addressKey = deriveAddressKey(properties.dataKey());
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
        if (request.getRequestURI().startsWith("/api/notifications/whatsapp/webhook")) {
            // Balde próprio: a plataforma entrega em rajada de IPs compartilhados e o PARAR não pode atrasar.
            rateLimiter.consume("webhook:" + address, requestsPerAddress / 3, WINDOW);
        } else if (OPEN_ROUTES.stream().anyMatch(request.getRequestURI()::startsWith)) {
            rateLimiter.consume("open:" + address, requestsPerAddress / OPEN_ROUTES_SHARE, WINDOW);
        }
    }

    /**
     * O x-real-ip só vale vindo de proxy confiável: configurado (Vercel/Nginx sobrescrevem o que o visitante
     * manda) ou da rede local/interna. Direto da internet, quem chama forjaria o cabeçalho e fugiria do limite.
     * Só um resumo com chave do endereço é guardado: quem lê o Redis não reverte o IP por força bruta.
     */
    private String anonymousAddress(HttpServletRequest request) {
        String remote = request.getRemoteAddr();
        String realIp = request.getHeader("x-real-ip");
        String address = realIp != null && (trustProxyHeaders || isLocalOrPrivate(remote)) ? realIp.strip() : remote;
        return HexFormat.of().formatHex(hmac(addressKey, address));
    }

    private static boolean isLocalOrPrivate(String address) {
        try {
            InetAddress parsed = InetAddress.getByName(address);
            return parsed.isLoopbackAddress() || parsed.isSiteLocalAddress() || parsed.isLinkLocalAddress();
        } catch (Exception e) {
            return false;
        }
    }

    /** Subchave só para isto, derivada da DATA_KEY: a chave de cifrar não é reusada como está. */
    private static SecretKeySpec deriveAddressKey(String dataKey) {
        byte[] decoded;
        try {
            decoded = Base64.getDecoder().decode(dataKey == null ? "" : dataKey.strip());
        } catch (IllegalArgumentException e) {
            decoded = new byte[0];
        }
        boolean zeroed = true;
        for (byte value : decoded) {
            zeroed &= value == 0;
        }
        if (decoded.length != 32 || zeroed) {
            // Sem reserva conhecida: quem lesse o Redis/banco reverteria o resumo por força bruta.
            throw new IllegalStateException(
                    "DATA_KEY precisa ter 32 bytes em base64. Gere com: openssl rand -base64 32");
        }
        return new SecretKeySpec(
                hmac(new SecretKeySpec(decoded, "HmacSHA256"), "radar:rate-limit-address:v1"), "HmacSHA256");
    }

    private static byte[] hmac(SecretKeySpec key, String text) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            return mac.doFinal(text.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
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
