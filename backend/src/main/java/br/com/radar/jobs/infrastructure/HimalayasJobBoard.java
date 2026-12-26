package br.com.radar.jobs.infrastructure;

import static br.com.radar.jobs.infrastructure.JobFields.join;
import static br.com.radar.jobs.infrastructure.JobFields.logo;
import static br.com.radar.jobs.infrastructure.JobFields.limit;
import static br.com.radar.jobs.infrastructure.JobFields.plainText;
import static br.com.radar.jobs.infrastructure.JobFields.text;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * Vagas remotas do Himalayas abertas a quem mora no Brasil, pela API oficial pública.
 * O crédito é a fonte gravada na vaga e o link é sempre o applicationLink oficial.
 */
@Component
public class HimalayasJobBoard implements JobBoard {

    private static final Duration TIMEOUT = Duration.ofSeconds(20);
    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    private static final int PAGES_PER_TERM = 3;

    private final JsonHttpClient http;
    private final String url;
    private final Clock clock;

    @Autowired
    HimalayasJobBoard(JsonHttpClient http, @Value("${radar.jobs.himalayas-url}") String url) {
        this(http, url, Clock.systemUTC());
    }

    HimalayasJobBoard(JsonHttpClient http, String url, Clock clock) {
        this.http = http;
        this.url = url;
        this.clock = clock;
    }

    /** Aceita mais de um termo, separados por vírgula: basta a vaga citar um. */
    @Override
    public List<Job> search(String terms) {
        Map<String, Job> found = new LinkedHashMap<>();
        int failedTerms = 0;
        List<String> wanted = List.of(terms.split(",")).stream().map(String::strip).filter(t -> !t.isBlank()).toList();
        for (String term : wanted) {
            if (!searchTerm(term, found)) {
                failedTerms++;
            }
        }
        if (!wanted.isEmpty() && failedTerms == wanted.size()) {
            throw new JobBoardUnavailableException("Himalayas", JsonHttpClient.NO_RESPONSE);
        }
        return found.values().stream()
                .sorted(Comparator.comparing(Job::publishedOn, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    private boolean searchTerm(String term, Map<String, Job> found) {
        for (int page = 1; page <= PAGES_PER_TERM; page++) {
            var uri = URI.create(url + "?q=" + URLEncoder.encode(term, StandardCharsets.UTF_8)
                    + "&country=BR&sort=recent&ai_training=hide&page=" + page);
            var response = http.get(uri, TIMEOUT);
            JsonNode jobs = response.body().path("jobs");
            if (!response.isSuccess() || !jobs.isArray()) {
                return page > 1;
            }
            jobs.forEach(node -> toJob(node, LocalDate.ofInstant(clock.instant(), ZONE)).ifPresent(job -> found.putIfAbsent(job.url(), job)));
            if (jobs.isEmpty()) {
                break;
            }
        }
        return true;
    }

    static Optional<Job> toJob(JsonNode node, LocalDate today) {
        String url = text(node, "applicationLink", 2000);
        LocalDate expiresOn = epochDate(node.path("expiryDate").asLong(0));
        if (!isHimalayasUrl(url) || expiresOn == null || expiresOn.isBefore(today) || !openToBrazil(node)) {
            return Optional.empty();
        }
        boolean worldwide = !node.path("locationRestrictions").isArray() || node.path("locationRestrictions").isEmpty();
        String description = join("\n\n", "Fonte: Himalayas", plainText(node, "description"));
        return Optional.of(new Job(
                url,
                text(node, "title", 300),
                text(node, "companyName", 200),
                join(" · ", "Remoto", worldwide ? "qualquer país" : "Brasil"),
                epochDate(node.path("pubDate").asLong(0)),
                limit(description, 12_000),
                logo(node, "companyLogo"),
                expiresOn));
    }

    private static boolean openToBrazil(JsonNode node) {
        JsonNode places = node.path("locationRestrictions");
        if (!places.isArray() || places.isEmpty()) {
            return true;
        }
        for (JsonNode place : places) {
            if ("Brazil".equalsIgnoreCase(place.asString(""))) {
                return true;
            }
        }
        return false;
    }

    private static LocalDate epochDate(long epochSeconds) {
        return epochSeconds <= 0 ? null : LocalDate.ofInstant(Instant.ofEpochSecond(epochSeconds), ZONE);
    }

    private static boolean isHimalayasUrl(String url) {
        return Job.isSafeUrl(url) && "himalayas.app".equals(URI.create(url).getHost());
    }
}
