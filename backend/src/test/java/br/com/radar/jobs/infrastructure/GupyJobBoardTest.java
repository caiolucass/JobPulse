package br.com.radar.jobs.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class GupyJobBoardTest {

    private final JsonMapper json = JsonMapper.builder().build();

    @Test
    void ignoresLookalikeDomainsAndConfidentialCompanies() {
        assertThat(GupyJobBoard.toJob(json.readTree("{\"jobUrl\":\"https://evilgupy.io/1\",\"name\":\"x\"}"))).isEmpty();
        assertThat(GupyJobBoard.toJob(json.readTree("{\"jobUrl\":\"https://a.gupy.io/1\",\"name\":\"x\",\"careerPageName\":\"Confidencial\"}"))).isEmpty();
    }

    @Test
    void acceptsLogosOnlyFromGupy() {
        String job = "{\"jobUrl\":\"https://a.gupy.io/1\",\"name\":\"Dev\",\"careerPageLogo\":\"%s\"}";
        String logo = "https://attachments.gupy.io/production/logo.png";
        assertThat(GupyJobBoard.toJob(json.readTree(job.formatted(logo))).orElseThrow().logo()).isEqualTo(logo);
        assertThat(GupyJobBoard.toJob(json.readTree(job.formatted("https://attachments.gupy.io.mau.com/x.png"))).orElseThrow().logo()).isEmpty();
    }

    @Test
    void removesHtmlFromTheDescription() {
        var job = GupyJobBoard.toJob(json.readTree("{\"jobUrl\":\"https://a.gupy.io/1\",\"name\":\"Dev\",\"careerPageName\":\"Acme\",\"description\":\"<p>Java</p>\",\"publishedDate\":\"2026-12-01T00:00:00Z\"}")).orElseThrow();
        assertThat(job.description()).isEqualTo("Java");
        assertThat(job.publishedOn()).isEqualTo(LocalDate.of(2026, 12, 1));
    }
}
