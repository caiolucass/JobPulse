package br.com.radar.jobs.infrastructure;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;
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
        String description = plainText(node.path("description").asString(""));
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

    private static String text(JsonNode node, String field, int max) {
        return limit(node.path(field).asString("").strip(), max);
    }

    private static String plainText(String html) {
        return limit(html.replaceAll("<[^>]+>", " ").replaceAll("[ \\t]+", " ").replace("\u0000", "").strip(), 12_000);
    }

    private static String limit(String text, int max) {
        return text.length() > max ? text.substring(0, max) : text;
    }

    private static String join(String separator, String... parts) {
        return Stream.of(parts).filter(part -> !part.isBlank()).collect(Collectors.joining(separator));
    }

    private static LocalDate date(String timestamp) {
        try {
            return LocalDate.parse(limit(timestamp, 10));
        } catch (DateTimeParseException e) {
            return null;
        }
    }
}
