package br.com.radar.jobs.infrastructure;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobPages;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.time.Duration;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * Anúncios públicos de sites que aceitam ser lidos por apps. A lista é fechada de propósito:
 * o link vem de fora, e o servidor não pode abrir um endereço qualquer. O LinkedIn não entra, porque proíbe.
 */
@Component
class PublicJobPages implements JobPages {

    private static final Duration TIMEOUT = Duration.ofSeconds(12);
    private static final Set<String> STANDARD_PAGES = Set.of("jobs.lever.co", "jobs.ashbyhq.com", "jobicy.com");
    private static final Set<String> GREENHOUSE_PAGES = Set.of("boards.greenhouse.io", "job-boards.greenhouse.io");
    private static final Pattern GREENHOUSE_JOB = Pattern.compile("/([a-zA-Z0-9_-]+)/jobs/(\\d+)/?");

    private final JsonHttpClient http;
    private final JobPageParser parser;

    PublicJobPages(JsonHttpClient http, JobPageParser parser) {
        this.http = http;
        this.parser = parser;
    }

    @Override
    public Optional<Job> read(String url) {
        if (!Job.isSafeUrl(url) || URI.create(url).getPort() != -1) {
            return Optional.empty();
        }
        URI page = URI.create(url);
        String host = page.getHost().toLowerCase();
        if (host.endsWith(".gupy.io")) {
            return http.getPage(page, TIMEOUT).flatMap(html -> parser.readGupy(url, html));
        }
        if (GREENHOUSE_PAGES.contains(host)) {
            return readGreenhouse(page);
        }
        return STANDARD_PAGES.contains(host) ? http.getPage(page, TIMEOUT).flatMap(html -> parser.readStandard(url, html)) : Optional.empty();
    }

    /** O Greenhouse tem uma API pública, feita para isso. */
    private Optional<Job> readGreenhouse(URI page) {
        Matcher path = GREENHOUSE_JOB.matcher(page.getPath());
        if (!path.matches()) {
            return Optional.empty();
        }
        var response = http.get(URI.create("https://boards-api.greenhouse.io/v1/boards/" + path.group(1) + "/jobs/" + path.group(2)), TIMEOUT);
        return response.isSuccess() ? parser.readGreenhouse(page.toString(), response.body()) : Optional.empty();
    }
}
