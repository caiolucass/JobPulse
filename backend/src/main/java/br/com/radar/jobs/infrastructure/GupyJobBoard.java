package br.com.radar.jobs.infrastructure;

import static br.com.radar.jobs.infrastructure.JobFields.date;
import static br.com.radar.jobs.infrastructure.JobFields.join;
import static br.com.radar.jobs.infrastructure.JobFields.plainText;
import static br.com.radar.jobs.infrastructure.JobFields.text;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/** Busca pública do portal da Gupy, sem login. Quem guarda o resultado é o {@link CachedJobBoard}. */
@Component
public class GupyJobBoard implements JobBoard {

    private static final Duration TIMEOUT = Duration.ofSeconds(20);
    /** O único endereço de imagens da Gupy que a política de segurança do app libera. */
    private static final String LOGOS = "https://attachments.gupy.io/";
    private static final Map<String, String> WORKPLACE = Map.of("remote", "Remoto", "hybrid", "Híbrido", "on-site", "Presencial");

    private final JsonHttpClient http;
    private final String url;

    GupyJobBoard(JsonHttpClient http, @Value("${radar.jobs.gupy-url}") String url) {
        this.http = http;
        this.url = url;
    }

    @Override
    public List<Job> search(String title) {
        var uri = URI.create(url + "?limit=50&offset=0&jobName=" + URLEncoder.encode(title, StandardCharsets.UTF_8));
        var response = http.get(uri, TIMEOUT);
        JsonNode data = response.body().path("data");
        if (!response.isSuccess() || !data.isArray()) {
            throw new JobBoardUnavailableException("Gupy", response.status());
        }
        List<Job> jobs = new ArrayList<>();
        data.forEach(node -> toJob(node).ifPresent(jobs::add));
        return jobs;
    }

    static Optional<Job> toJob(JsonNode node) {
        String jobUrl = text(node, "jobUrl", 2000);
        String company = text(node, "careerPageName", 200);
        if (!isGupyUrl(jobUrl) || company.matches("(?i)(empresa\\s+)?confidencial")) {
            return Optional.empty();
        }
        String city = join(", ", text(node, "city", 80), text(node, "state", 80));
        String location = join(" · ", WORKPLACE.getOrDefault(text(node, "workplaceType", 20), ""), city);
        String description = plainText(node, "description");
        return Optional.of(new Job(jobUrl, text(node, "name", 300), company, location, date(text(node, "publishedDate", 40)), description, logo(node)));
    }

    /** Domínio parecido não passa por oficial. */
    private static boolean isGupyUrl(String url) {
        return Job.isSafeUrl(url) && ("." + URI.create(url).getHost()).endsWith(".gupy.io");
    }

    private static String logo(JsonNode node) {
        String logo = text(node, "careerPageLogo", 500);
        return logo.startsWith(LOGOS) ? logo : "";
    }
}
