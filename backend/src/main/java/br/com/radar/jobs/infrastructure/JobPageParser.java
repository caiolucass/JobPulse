package br.com.radar.jobs.infrastructure;

import static br.com.radar.jobs.infrastructure.JobFields.date;
import static br.com.radar.jobs.infrastructure.JobFields.join;
import static br.com.radar.jobs.infrastructure.JobFields.logo;
import static br.com.radar.jobs.infrastructure.JobFields.plainText;
import static br.com.radar.jobs.infrastructure.JobFields.text;
import static br.com.radar.jobs.infrastructure.JobFields.workplace;

import br.com.radar.jobs.domain.Job;
import java.util.Optional;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.MissingNode;

/** Tira a vaga dos dados que a própria página publica para outros programas. Sem cargo ou sem descrição, não há vaga. */
@Component
class JobPageParser {

    /** O padrão schema.org, que o Google também lê. */
    private static final Pattern STANDARD_DATA = Pattern.compile("(?is)<script[^>]*application/ld\\+json[^>]*>(.*?)</script>");
    private static final Pattern GUPY_DATA = Pattern.compile("(?is)<script[^>]*id=\"__NEXT_DATA__\"[^>]*>(.*?)</script>");

    private final JsonMapper json;

    JobPageParser(JsonMapper json) {
        this.json = json;
    }

    Optional<Job> readStandard(String url, String html) {
        return dataIn(html, STANDARD_DATA).filter(data -> "JobPosting".equals(text(data, "@type", 40))).findFirst().flatMap(data -> {
            JsonNode company = data.path("hiringOrganization");
            String remote = "TELECOMMUTE".equals(text(data, "jobLocationType", 40)) ? "Remoto" : "";
            JsonNode places = data.path("jobLocation");
            JsonNode address = (places.isArray() ? places.path(0) : places).path("address");
            String city = join(", ", text(address, "addressLocality", 80), text(address, "addressRegion", 80), text(address, "addressCountry", 80));
            return create(url, text(data, "title", 300), text(company, "name", 200), join(" · ", remote, city), text(data, "datePosted", 40), plainText(data, "description"), logo(company, "logo"));
        });
    }

    Optional<Job> readGupy(String url, String html) {
        return dataIn(html, GUPY_DATA).map(data -> data.path("props").path("pageProps").path("job")).filter(JsonNode::isObject).findFirst().flatMap(data -> {
            JsonNode company = data.path("careerPage");
            String city = join(", ", text(data, "addressCity", 80), text(data, "addressState", 80));
            String description = join("\n", plainText(data, "description"), plainText(data, "responsibilities"), plainText(data, "prerequisites"), plainText(data, "relevantExperiences"));
            return create(url, text(data, "name", 300), text(company, "name", 200), join(" · ", workplace(text(data, "workplaceType", 20)), city), text(data, "publishedAt", 40), description, logo(company, "urlLogo"));
        });
    }

    /** A API manda a descrição com o HTML escapado. */
    Optional<Job> readGreenhouse(String url, JsonNode data) {
        String description = plainText(HtmlUtils.htmlUnescape(data.path("content").asString("")));
        return create(url, text(data, "title", 300), text(data, "company_name", 200), text(data.path("location"), "name", 150), text(data, "first_published", 40), description, "");
    }

    private static Optional<Job> create(String url, String title, String company, String location, String publishedOn, String description, String logo) {
        return title.isBlank() || description.isBlank()
                ? Optional.empty()
                : Optional.of(new Job(url, HtmlUtils.htmlUnescape(title), HtmlUtils.htmlUnescape(company), location, date(publishedOn), description, logo));
    }

    private Stream<JsonNode> dataIn(String html, Pattern script) {
        return script.matcher(html).results().map(this::parse);
    }

    private JsonNode parse(MatchResult script) {
        try {
            return json.readTree(script.group(1));
        } catch (JacksonException e) {
            return MissingNode.getInstance();
        }
    }
}
