package br.com.radar.shared.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.radar.shared.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RequestGuardFilterTest {

    private final java.util.List<String> buckets = new java.util.ArrayList<>();
    private final RequestGuardFilter filter = new RequestGuardFilter(
            (name, limit, window) -> buckets.add(name),
            new AppProperties("https://exemplo.com", "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=", List.of(), 450, false));

    private static MockHttpServletRequest chunked(byte[] body) {
        var request = new MockHttpServletRequest("POST", "/api/documents") {
            @Override
            public long getContentLengthLong() {
                return -1; // chunked: sem Content-Length
            }
        };
        request.setContent(body);
        request.setRemoteAddr("127.0.0.1");
        return request;
    }

    @Test
    void refusesAChunkedBodyBiggerThanTheCeiling() {
        var request = chunked(new byte[4_600_000]);
        assertThatThrownBy(() -> filter.doFilterInternal(request, new MockHttpServletResponse(), (req, res) -> {
                    try {
                        ((HttpServletRequest) req).getInputStream().readAllBytes();
                    } catch (IOException e) {
                        throw new RuntimeException(e);
                    }
                }))
                .rootCause()
                .isInstanceOf(RequestGuardFilter.BodyTooLargeException.class);
    }

    @Test
    void letsASmallChunkedBodyThrough() throws Exception {
        var request = chunked("{}".getBytes());
        var seen = new StringBuilder();
        filter.doFilterInternal(request, new MockHttpServletResponse(), (req, res) -> {
            try {
                seen.append(new String(((HttpServletRequest) req).getInputStream().readAllBytes()));
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
        });
        assertThat(seen).hasToString("{}");
    }

    @Test
    void ignoresARealIpForgedFromTheInternet() throws Exception {
        var first = chunked("{}".getBytes());
        first.setRemoteAddr("203.0.113.9");
        first.addHeader("x-real-ip", "198.51.100.1");
        var second = chunked("{}".getBytes());
        second.setRemoteAddr("203.0.113.9");
        second.addHeader("x-real-ip", "198.51.100.2");
        filter.doFilterInternal(first, new MockHttpServletResponse(), (req, res) -> {});
        filter.doFilterInternal(second, new MockHttpServletResponse(), (req, res) -> {});
        assertThat(buckets).hasSize(2);
        assertThat(buckets.get(0)).isEqualTo(buckets.get(1));
        assertThat(buckets.get(0)).doesNotContain("203.0.113.9");
    }

    @Test
    void webhookDoWhatsappTemBaldeProprioDeLimite() throws Exception {
        var request = new MockHttpServletRequest("POST", "/api/notifications/whatsapp/webhook");
        request.setRemoteAddr("203.0.113.9");
        filter.doFilterInternal(request, new MockHttpServletResponse(), (req, res) -> {});
        assertThat(buckets).hasSize(2);
        assertThat(buckets.get(1)).startsWith("webhook:");
    }

    @Test
    void trustsARealIpFromTheLocalProxy() throws Exception {
        var first = chunked("{}".getBytes());
        first.addHeader("x-real-ip", "198.51.100.1");
        var second = chunked("{}".getBytes());
        second.addHeader("x-real-ip", "198.51.100.2");
        filter.doFilterInternal(first, new MockHttpServletResponse(), (req, res) -> {});
        filter.doFilterInternal(second, new MockHttpServletResponse(), (req, res) -> {});
        assertThat(buckets.get(0)).isNotEqualTo(buckets.get(1));
    }
}
