package br.com.radar.jobs.infrastructure;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.SearchProfile;
import java.net.URI;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Traduz entre o domínio e o formato gravado pelo app, cujos campos são em português. */
@Component
class JobDocumentMapper {

    private final JsonMapper json;

    JobDocumentMapper(JsonMapper json) {
        this.json = json;
    }

    SearchProfile toProfile(String document) {
        JsonNode node = json.readTree(document);
        return SearchProfile.of(text(node, "alvo"), text(node, "tecs"), text(node, "cv"), node.path("minimo").asInt(3));
    }

    Job toJob(String document) {
        JsonNode node = json.readTree(document);
        return new Job(text(node, "url"), text(node, "cargo"), text(node, "empresa"), text(node, "local"), date(text(node, "publicada")), text(node, "descricao"), text(node, "logo"), date(text(node, "expira")));
    }

    String toJobDocument(Job job, Instant foundAt) {
        Map<String, Object> document = new LinkedHashMap<>();
        document.put("url", job.url());
        document.put("cargo", job.title());
        document.put("empresa", job.company());
        document.put("local", job.location());
        document.put("publicada", job.publishedOn() == null ? "" : job.publishedOn().toString());
        document.put("expira", job.expiresOn() == null ? "" : job.expiresOn().toString());
        document.put("logo", job.logo());
        document.put("fonte", sourceOf(job));
        document.put("descricao", job.description());
        document.put("status", "nova");
        document.put("criada", foundAt.toString());
        return json.writeValueAsString(document);
    }

    String toAlertDocument(Job job, Instant foundAt) {
        Map<String, Object> document = new LinkedHashMap<>();
        document.put("tipo", "match");
        document.put("texto", job.title() + " · " + job.company());
        document.put("vagaId", job.id());
        document.put("criado", foundAt.toString());
        document.put("lido", false);
        return json.writeValueAsString(document);
    }

    /** Mesmos nomes de jobSource() em frontend/src/domain/jobs.js. */
    private static String sourceOf(Job job) {
        String host = URI.create(job.url()).getHost();
        if (host.endsWith("jobicy.com")) return "Jobicy";
        if (host.endsWith("himalayas.app")) return "Himalayas";
        if (host.endsWith("greenhouse.io")) return "Greenhouse";
        if (host.endsWith("lever.co")) return "Lever";
        if (host.endsWith("ashbyhq.com")) return "Ashby";
        return "Gupy";
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asString("");
    }

    private static LocalDate date(String text) {
        try {
            return LocalDate.parse(text);
        } catch (DateTimeParseException e) {
            return null;
        }
    }
}
