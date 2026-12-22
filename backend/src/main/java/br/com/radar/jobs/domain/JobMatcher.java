package br.com.radar.jobs.domain;

import java.util.List;
import java.util.Optional;

/** Mesma regra de matchJob() em frontend/src/domain/matching.js. Os casos de teste são os mesmos dos dois lados. */
public class JobMatcher {

    private final TechnologyCatalog catalog;

    public JobMatcher(TechnologyCatalog catalog) {
        this.catalog = catalog;
    }

    public MatchResult match(Job job, SearchProfile profile) {
        List<String> known = catalog.findIn(profile.technologies() + "\n" + profile.resume());
        List<String> common = catalog.findIn(job.title() + " " + job.description()).stream().filter(known::contains).toList();
        Optional<String> foreignLanguage = foreignLanguage(job.title(), known);
        return new MatchResult(common, foreignLanguage, foreignLanguage.isEmpty() && common.size() >= profile.minimumMatches());
    }

    private Optional<String> foreignLanguage(String title, List<String> known) {
        List<String> languages = catalog.findIn(title).stream().filter(catalog::isLanguage).toList();
        return languages.stream().anyMatch(known::contains) ? Optional.empty() : languages.stream().findFirst();
    }
}
