package br.com.radar.jobs.domain;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/** Cargo e empresa: o que identifica a mesma vaga em sites diferentes. */
public record JobIdentity(String title, String company) {

    private static final double SAME_TITLE = 0.7;
    private static final int MIN_COMPANY = 3;

    public boolean isSameAs(JobIdentity other) {
        return isSameCompany(other.company) && titleSimilarity(other.title) >= SAME_TITLE;
    }

    /** "Acme" e "Acme Brasil" são a mesma; um nome curto demais só vale se for igual. */
    private boolean isSameCompany(String other) {
        String mine = String.join(" ", wordsOf(company));
        String theirs = String.join(" ", wordsOf(other));
        if (mine.isEmpty() || theirs.isEmpty()) {
            return false;
        }
        boolean isLongEnough = Math.min(mine.length(), theirs.length()) >= MIN_COMPANY;
        return mine.equals(theirs) || (isLongEnough && ((" " + mine + " ").contains(" " + theirs + " ") || (" " + theirs + " ").contains(" " + mine + " ")));
    }

    /** Palavras em comum sobre o total de palavras dos dois cargos: de 0 a 1. */
    public double titleSimilarity(String other) {
        Set<String> mine = new HashSet<>(Arrays.asList(wordsOf(title)));
        Set<String> theirs = new HashSet<>(Arrays.asList(wordsOf(other)));
        Set<String> all = new HashSet<>(mine);
        all.addAll(theirs);
        mine.retainAll(theirs);
        return all.isEmpty() ? 0 : (double) mine.size() / all.size();
    }

    private static String[] wordsOf(String text) {
        // Código da vaga entre colchetes ("[Job - 33125] Software Architect") é da
        // fonte, não do cargo: a mesma vaga em outra fonte vem sem ele. Colchete sem
        // número ("[Remoto]") e número curto ("Java 8") são do cargo e ficam.
        String plain = Normalizer.normalize((text == null ? "" : text).replaceAll("\\[[^]]*\\d[^]]*]", " "), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
        return Arrays.stream(plain.split("[^\\p{L}\\p{N}+#]+"))
                .filter(word -> !word.isEmpty() && !(word.length() >= 4 && word.chars().allMatch(Character::isDigit)))
                .toArray(String[]::new);
    }
}
