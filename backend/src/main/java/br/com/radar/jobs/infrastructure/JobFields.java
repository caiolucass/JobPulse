package br.com.radar.jobs.infrastructure;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.web.util.HtmlUtils;
import tools.jackson.databind.JsonNode;

/** Leitura dos campos que os portais mandam: sempre com limite, e sem HTML. */
final class JobFields {

    private static final List<String> LOGOS = List.of("https://attachments.gupy.io/", "https://jobicy.com/data/",
            "https://cdn-images.himalayas.app/", "https://lever-client-logos.s3.amazonaws.com/");
    private static final Map<String, String> WORKPLACE = Map.of("remote", "Remoto", "hybrid", "Híbrido", "on-site", "Presencial");

    private JobFields() {}

    static String text(JsonNode node, String field, int max) {
        return limit(node.path(field).asString("").strip(), max);
    }

    static String plainText(JsonNode node, String field) {
        return plainText(node.path(field).asString(""));
    }

    /** Parágrafos e itens continuam em linhas separadas: a análise lê uma linha por requisito. */
    static String plainText(String html) {
        String text = html.replaceAll("(?i)</(p|li|div|ul|ol|h[1-6])>|<br\\s*/?>", "\n").replaceAll("<[^>]+>", " ");
        String readable = HtmlUtils.htmlUnescape(text).replace('\u00a0', ' ').replace("\0", "");
        return limit(readable.replaceAll("[ \\t]+", " ").replaceAll("\\s*\\n\\s*", "\n").strip(), 12_000);
    }

    /** Só imagens dos endereços que a política de segurança do app libera. */
    static String logo(JsonNode node, String field) {
        return logoUrl(text(node, field, 500));
    }

    static String logoUrl(String logo) {
        String value = limit(logo == null ? "" : logo.strip(), 500);
        return LOGOS.stream().anyMatch(value::startsWith) ? value : "";
    }

    static String workplace(String type) {
        return WORKPLACE.getOrDefault(type, "");
    }

    static String limit(String text, int max) {
        return text.length() > max ? text.substring(0, max) : text;
    }

    static String join(String separator, String... parts) {
        return Stream.of(parts).filter(part -> !part.isBlank()).collect(Collectors.joining(separator));
    }

    static LocalDate date(String timestamp) {
        try {
            return LocalDate.parse(limit(timestamp, 10));
        } catch (DateTimeParseException e) {
            return null;
        }
    }
}
