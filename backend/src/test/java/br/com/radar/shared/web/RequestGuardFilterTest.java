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

    private final RequestGuardFilter filter =
            new RequestGuardFilter((name, limit, window) -> {}, new AppProperties("https://exemplo.com", "", List.of(), 450));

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
}
