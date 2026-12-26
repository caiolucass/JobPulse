package br.com.radar.jobs.infrastructure;

import static br.com.radar.jobs.infrastructure.JobFields.date;
import static br.com.radar.jobs.infrastructure.JobFields.join;
import static br.com.radar.jobs.infrastructure.JobFields.plainText;
import static br.com.radar.jobs.infrastructure.JobFields.text;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.jobs.domain.TechnologyCatalog;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;
import tools.jackson.databind.JsonNode;

/**
 * Vagas diretas das empresas, pelos feeds públicos dos ATS Greenhouse, Lever e Ashby.
 * A lista é curada: empresas que contratam no Brasil ou na América Latina.
 */
@Component
public class AtsJobBoard implements JobBoard {

    private enum Ats { GREENHOUSE, LEVER, ASHBY }

    record Company(Ats ats, String slug, String name) {}

    private record Candidate(Company company, JsonNode node, String title, String location, LocalDate publishedOn) {}

    static final List<Company> COMPANIES = List.of(
            new Company(Ats.GREENHOUSE, "vtex", "VTEX"),
            new Company(Ats.GREENHOUSE, "quintoandar", "QuintoAndar"),
            new Company(Ats.GREENHOUSE, "gympass", "Wellhub"),
            new Company(Ats.GREENHOUSE, "inter", "Inter"),
            new Company(Ats.GREENHOUSE, "ebanx", "EBANX"),
            new Company(Ats.GREENHOUSE, "stone", "Stone"),
            new Company(Ats.GREENHOUSE, "c6bank", "C6 Bank"),
            new Company(Ats.LEVER, "ciandt", "CI&T"),
            new Company(Ats.ASHBY, "nubank", "Nubank"));

    private static final Duration TIMEOUT = Duration.ofSeconds(20);
    /** A API da Lever não manda logotipo; ele fica na página pública da empresa. */
    private static final Pattern LEVER_LOGO =
            Pattern.compile("https://lever-client-logos\\.s3\\.amazonaws\\.com/[^\"'\\s<>]+");
    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    private static final int MAX_AGE_DAYS = 14;
    private static final int MAX_DETAILS = 20;
    private static final List<String> ELIGIBLE = List.of(
            "brazil", "brasil", "são paulo", "sao paulo", "latam", "latin america", "américa latina", "america latina");
    private static final List<String> REMOTE = List.of("remote", "remoto", "homeoffice", "home office", "anywhere", "worldwide");
    private static final List<String> ENGINEERING = List.of(
            "backend", "back-end", "software", "desenvolvedor", "desenvolvedora", "engenheiro", "engenheira", "developer", "engineer");

    private final JsonHttpClient http;
    private final Clock clock;
    private final List<Company> companies;
    private final String greenhouseUrl;
    private final String leverUrl;
    private final String ashbyUrl;
    private final TechnologyCatalog catalog;

    @Autowired
    AtsJobBoard(JsonHttpClient http, TechnologyCatalog catalog,
            @Value("${radar.jobs.greenhouse-url}") String greenhouseUrl,
            @Value("${radar.jobs.lever-url}") String leverUrl,
            @Value("${radar.jobs.ashby-url}") String ashbyUrl) {
        this(http, Clock.systemUTC(), COMPANIES, greenhouseUrl, leverUrl, ashbyUrl, catalog);
    }

    AtsJobBoard(JsonHttpClient http, Clock clock, List<Company> companies, String greenhouseUrl, String leverUrl,
            String ashbyUrl, TechnologyCatalog catalog) {
        this.http = http;
        this.clock = clock;
        this.companies = companies;
        this.greenhouseUrl = greenhouseUrl;
        this.leverUrl = leverUrl;
        this.ashbyUrl = ashbyUrl;
        this.catalog = catalog;
    }

    /** Aceita mais de um termo, separados por vírgula: basta a vaga citar um. */
    @Override
    public List<Job> search(String terms) {
        List<String> wanted = List.of(terms.split(",")).stream()
                .map(String::strip).filter(term -> !term.isBlank()).toList();
        if (wanted.isEmpty()) {
            return List.of();
        }
        Map<String, Job> found = new LinkedHashMap<>();
        int failures = 0;
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<List<Job>>> searches = companies.stream()
                    .map(company -> executor.submit(() -> searchCompany(company, wanted)))
                    .toList();
            for (Future<List<Job>> search : searches) {
                try {
                    search.get().forEach(job -> found.putIfAbsent(job.url(), job));
                } catch (Exception e) {
                    failures++;
                }
            }
        }
        if (failures == companies.size()) {
            throw new JobBoardUnavailableException("ATS", JsonHttpClient.NO_RESPONSE);
        }
        return found.values().stream()
                .sorted(Comparator.comparing(Job::publishedOn, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(60)
                .toList();
    }

    private List<Job> searchCompany(Company company, List<String> wanted) {
        JsonNode jobs = fetch(listUrl(company));
        List<Candidate> candidates = new ArrayList<>();
        jobs.forEach(node -> candidate(company, node).ifPresent(candidates::add));
        candidates.sort(Comparator.comparing(Candidate::publishedOn, Comparator.nullsLast(Comparator.reverseOrder())));
        List<Job> found = new ArrayList<>();
        int details = 0;
        for (Candidate candidate : candidates) {
            if (!isRecent(candidate.publishedOn()) || !isEligible(candidate.location())) {
                continue;
            }
            boolean titleMatches = matchesAny(candidate.title(), wanted, catalog);
            if (!titleMatches && !containsAny(candidate.title(), ENGINEERING)) {
                continue;
            }
            JsonNode node = candidate.node();
            if (company.ats() == Ats.GREENHOUSE) {
                if (details++ >= MAX_DETAILS) {
                    break;
                }
                node = fetch(greenhouseUrl + company.slug() + "/jobs/" + node.path("id").asString(""));
            }
            toJob(company, node, wanted, catalog).ifPresent(found::add);
        }
        if (company.ats() == Ats.LEVER && !found.isEmpty()) {
            String logo = leverLogo(company);
            if (!logo.isBlank()) {
                return found.stream().map(job -> withLogo(job, logo)).toList();
            }
        }
        return found;
    }

    private String leverLogo(Company company) {
        return http.getPage(URI.create("https://jobs.lever.co/" + company.slug()), TIMEOUT)
                .map(AtsJobBoard::leverLogoIn).orElse("");
    }

    static String leverLogoIn(String html) {
        return LEVER_LOGO.matcher(html == null ? "" : html).results().findFirst()
                .map(match -> JobFields.logoUrl(match.group())).orElse("");
    }

    private static Job withLogo(Job job, String logo) {
        return new Job(job.url(), job.title(), job.company(), job.location(), job.publishedOn(),
                job.description(), logo, job.expiresOn());
    }

    private JsonNode fetch(String url) {
        var response = http.get(URI.create(url), TIMEOUT);
        JsonNode body = response.body();
        JsonNode jobs = body.isArray() ? body : body.path("jobs");
        if (!response.isSuccess() || (!jobs.isArray() && !body.has("title"))) {
            throw new JobBoardUnavailableException("ATS", response.status());
        }
        return jobs.isArray() ? jobs : body;
    }

    private String listUrl(Company company) {
        return switch (company.ats()) {
            case GREENHOUSE -> greenhouseUrl + company.slug() + "/jobs";
            case LEVER -> leverUrl + company.slug() + "?mode=json";
            case ASHBY -> ashbyUrl + company.slug();
        };
    }

    private Optional<Candidate> candidate(Company company, JsonNode node) {
        String title = text(node, company.ats() == Ats.LEVER ? "text" : "title", 300);
        if (title.isBlank()) {
            return Optional.empty();
        }
        return Optional.of(new Candidate(company, node, title, location(company, node), publishedOn(company, node)));
    }

    static Optional<Job> toJob(Company company, JsonNode node, List<String> wanted, TechnologyCatalog catalog) {
        String url = switch (company.ats()) {
            case GREENHOUSE -> text(node, "absolute_url", 2000);
            case LEVER -> text(node, "hostedUrl", 2000);
            case ASHBY -> text(node, "jobUrl", 2000);
        };
        String title = text(node, company.ats() == Ats.LEVER ? "text" : "title", 300);
        String description = description(company, node);
        if (!isAtsUrl(company.ats(), url) || !matchesAny(title + "\n" + description, wanted, catalog)) {
            return Optional.empty();
        }
        String name = company.ats() == Ats.GREENHOUSE ? text(node, "company_name", 200) : company.name();
        return Optional.of(new Job(url, title, name.isBlank() ? company.name() : name,
                location(company, node), publishedOn(company, node), description, ""));
    }

    private static String description(Company company, JsonNode node) {
        return switch (company.ats()) {
            case GREENHOUSE -> plainText(HtmlUtils.htmlUnescape(text(node, "content", 100_000)));
            case LEVER -> {
                StringBuilder text = new StringBuilder(plainText(node, "descriptionPlain"));
                node.path("lists").forEach(list -> text.append("\n\n").append(text(list, "text", 300))
                        .append("\n").append(plainText(list, "content")));
                yield JobFields.limit(text.toString().strip(), 12_000);
            }
            case ASHBY -> plainText(node, "descriptionPlain");
        };
    }

    private static String location(Company company, JsonNode node) {
        return switch (company.ats()) {
            case GREENHOUSE -> text(node.path("location"), "name", 200);
            case LEVER -> join(" · ", text(node.path("categories"), "location", 200),
                    "remote".equalsIgnoreCase(text(node, "workplaceType", 30)) ? "Remoto" : "");
            case ASHBY -> {
                List<String> places = new ArrayList<>();
                places.add(text(node, "location", 200));
                node.path("secondaryLocations").forEach(place -> places.add(text(place, "location", 200)));
                if (node.path("isRemote").asBoolean(false) || "Remote".equalsIgnoreCase(text(node, "workplaceType", 30))) {
                    places.add("Remoto");
                }
                yield join(" · ", places.toArray(String[]::new));
            }
        };
    }

    private static LocalDate publishedOn(Company company, JsonNode node) {
        return switch (company.ats()) {
            case GREENHOUSE -> date(text(node, "first_published", 40));
            case LEVER -> node.path("createdAt").asLong(0) <= 0 ? null
                    : LocalDate.ofInstant(Instant.ofEpochMilli(node.path("createdAt").asLong()), ZONE);
            case ASHBY -> date(text(node, "publishedAt", 40));
        };
    }

    private boolean isRecent(LocalDate publishedOn) {
        LocalDate today = LocalDate.ofInstant(clock.instant(), ZONE);
        return publishedOn != null && !publishedOn.isBefore(today.minusDays(MAX_AGE_DAYS)) && !publishedOn.isAfter(today.plusDays(1));
    }

    /** Brasil/LATAM sempre; remoto sem lugar também. Remoto preso a outra cidade, não. */
    static boolean isEligible(String location) {
        String lower = location.toLowerCase(Locale.ROOT);
        if (containsAny(lower, ELIGIBLE)) {
            return true;
        }
        return containsAny(lower, REMOTE) && lower.replaceAll("remote|remoto|homeoffice|home office|anywhere|worldwide|[·,\\-]", " ").isBlank();
    }

    /**
     * Tecnologia procurada casa pelo catálogo, não por pedaço de palavra: "java" não
     * casa "javascript", "go" não casa "google" nem "good", e os apelidos casam
     * ("postgres" para PostgreSQL, "k8s" para Kubernetes, "microservices").
     */
    static boolean matchesAny(String text, List<String> wanted, TechnologyCatalog catalog) {
        return wanted.stream().anyMatch(technology -> catalog.mentions(technology, text));
    }

    private static boolean containsAny(String text, List<String> terms) {
        String lower = text.toLowerCase(Locale.ROOT);
        return terms.stream().anyMatch(lower::contains);
    }

    private static boolean isAtsUrl(Ats ats, String url) {
        if (!Job.isSafeUrl(url)) {
            return false;
        }
        String host = URI.create(url).getHost();
        String domain = switch (ats) {
            case GREENHOUSE -> "greenhouse.io";
            case LEVER -> "lever.co";
            case ASHBY -> "ashbyhq.com";
        };
        return host.equals(domain) || host.endsWith("." + domain);
    }
}
