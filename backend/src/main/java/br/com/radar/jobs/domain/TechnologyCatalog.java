package br.com.radar.jobs.domain;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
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

    public boolean isLanguage(String technology) {
        return languages.contains(technology);
    }
}
