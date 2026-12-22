package br.com.radar.jobs.domain;

import java.util.Arrays;
import java.util.List;

/** O que a pessoa procura, tirado do currículo base e das preferências. */
public record SearchProfile(List<String> targetTitles, String technologies, String resume, int minimumMatches) {

    private static final int MAX_TITLES = 4;
    private static final int DEFAULT_MINIMUM = 3;

    public static SearchProfile of(String titlesByComma, String technologies, String resume, int minimumMatches) {
        List<String> titles = Arrays.stream(titlesByComma.split(",")).map(String::strip).filter(title -> !title.isEmpty()).limit(MAX_TITLES).toList();
        return new SearchProfile(titles, technologies, resume, Math.clamp(minimumMatches, 1, 15));
    }

    public static SearchProfile empty() {
        return of("", "", "", DEFAULT_MINIMUM);
    }
}
