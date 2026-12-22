package br.com.radar.jobs.domain;

import java.util.List;
import java.util.Optional;

/** O quanto uma vaga combina. foreignLanguage: linguagem pedida no título que a pessoa não tem. */
public record MatchResult(List<String> commonTechnologies, Optional<String> foreignLanguage, boolean isMatch) {

    public boolean isRelevant() {
        return foreignLanguage.isEmpty() && !commonTechnologies.isEmpty();
    }
}
