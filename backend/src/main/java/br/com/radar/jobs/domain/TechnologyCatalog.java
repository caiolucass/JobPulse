package br.com.radar.jobs.domain;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Tecnologias conhecidas e como aparecem escritas. */
public class TechnologyCatalog {

    // As bordas evitam "Java" em "JavaScript" e "Go" em "Google".
    private static final String START = "(?<![\\p{L}\\p{N}_])(?:";
    private static final String END = ")(?![\\p{L}\\p{N}_])";

    private final Map<String, Pattern> patterns = new LinkedHashMap<>();
    private final Set<String> languages;

    public TechnologyCatalog(Map<String, String> expressions, Set<String> languages) {
        expressions.forEach((name, expression) -> patterns.put(name, Pattern.compile(START + expression + END, Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE)));
        this.languages = Set.copyOf(languages);
    }

    public List<String> findIn(String text) {
        return patterns.entrySet().stream().filter(entry -> entry.getValue().matcher(text).find()).map(Map.Entry::getKey).toList();
    }

    /** Na ordem em que a pessoa escreveu: a primeira tecnologia dela é a prioridade dela. */
    public List<String> findInOrderOfAppearance(String text) {
        record Found(String name, int at) {}
        return patterns.entrySet().stream()
                .map(entry -> {
                    Matcher matcher = entry.getValue().matcher(text);
                    return matcher.find() ? new Found(entry.getKey(), matcher.start()) : null;
                })
                .filter(found -> found != null)
                .sorted(Comparator.comparingInt(Found::at))
                .map(Found::name)
                .toList();
    }

    /**
     * O texto cita esta tecnologia, pelos apelidos conhecidos dela ("postgres", "k8s",
     * "microservices") e sem casar pedaço de outra palavra ("java" em "javascript",
     * "go" em "google"). Tecnologia fora do catálogo casa só como palavra inteira.
     */
    public boolean mentions(String technology, String text) {
        return patterns.entrySet().stream()
                .filter(entry -> entry.getKey().equalsIgnoreCase(technology))
                .findFirst()
                .map(entry -> entry.getValue().matcher(text).find())
                .orElseGet(() -> Pattern.compile(START + Pattern.quote(technology) + END,
                        Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE).matcher(text).find());
    }

    public boolean isLanguage(String technology) {
        return languages.contains(technology);
    }
}
