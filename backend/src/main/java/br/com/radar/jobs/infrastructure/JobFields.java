package br.com.radar.jobs.infrastructure;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.web.util.HtmlUtils;
import tools.jackson.databind.JsonNode;

/** Leitura dos campos que os portais mandam: sempre com limite, e sem HTML. */
final class JobFields {

    private JobFields() {}

    static String text(JsonNode node, String field, int max) {
        return limit(node.path(field).asString("").strip(), max);
    }

    static String plainText(JsonNode node, String field) {
        String html = node.path(field).asString("");
        return limit(HtmlUtils.htmlUnescape(html.replaceAll("<[^>]+>", " ")).replaceAll("[ \\t]+", " ").replace("\u0000", "").strip(), 12_000);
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
