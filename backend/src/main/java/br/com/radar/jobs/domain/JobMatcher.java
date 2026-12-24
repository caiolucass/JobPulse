package br.com.radar.jobs.domain;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Mesma regra de matchJob() em frontend/src/domain/matching.js. Os casos de teste são os mesmos dos dois lados. */
public class JobMatcher {

    /** Áreas que um cargo pode declarar; área diferente da procurada não é a mesma vaga. */
    private static final Map<String, List<String>> AREAS = Map.ofEntries(
            Map.entry("backend", List.of("backend", "back end")),
            Map.entry("frontend", List.of("frontend", "front end")),
            Map.entry("fullstack", List.of("fullstack", "full stack")),
            Map.entry("mobile", List.of("mobile", "android", "ios")),
            Map.entry("devops", List.of("devops", "sre")),
            Map.entry("data", List.of("dados", "data", "analytics")),
            Map.entry("qa", List.of("qa", "qualidade", "testes", "testing", "quality")),
            Map.entry("security", List.of("seguranca", "ciberseguranca", "security")),
            Map.entry("infrastructure", List.of("infraestrutura", "infrastructure", "infra", "redes")),
            Map.entry("support", List.of("suporte", "support", "helpdesk")));

    private static final Set<String> DEVELOPER_WORDS = Set.of(
            "desenvolvedor", "desenvolvedora", "developer", "programador", "programadora",
            "engenheiro", "engenheira", "engineer", "software", "dev");

    private final TechnologyCatalog catalog;

    public JobMatcher(TechnologyCatalog catalog) {
        this.catalog = catalog;
    }

    public MatchResult match(Job job, SearchProfile profile) {
        // A tecnologia citada no cargo buscado também conta: quem só preencheu
        // "Desenvolvedor Java" procura Java, mesmo sem currículo ou tecnologias salvas.
        String wanted = String.join("\n", profile.targetTitles());
        List<String> known = catalog.findIn(profile.technologies() + "\n" + profile.resume() + "\n" + wanted);
        List<String> common = catalog.findIn(job.title() + " " + job.description()).stream().filter(known::contains).toList();
        List<String> inTitle = catalog.findIn(job.title()).stream().filter(known::contains).toList();
        Optional<String> foreignLanguage = foreignLanguage(job.title(), known);
        // Perfil genérico, sem tecnologia conhecida em cargo, tecnologias ou currículo:
        // "Desenvolvedor Backend" não pode voltar sempre de mãos vazias. Vale o cargo/área
        // do título (portal que busca por cargo, como a Gupy), nunca outra linguagem.
        boolean matchesRole = known.isEmpty() && foreignLanguage.isEmpty()
                && roleMatches(profile.targetTitles(), job.title());
        return new MatchResult(common, inTitle, foreignLanguage, matchesRole,
                foreignLanguage.isEmpty() && common.size() >= profile.minimumMatches());
    }

    private Optional<String> foreignLanguage(String title, List<String> known) {
        List<String> languages = catalog.findIn(title).stream().filter(catalog::isLanguage).toList();
        return languages.stream().anyMatch(known::contains) ? Optional.empty() : languages.stream().findFirst();
    }

    /**
     * A área procurada manda: vaga da mesma área entra; vaga de outra área
     * ("Desenvolvedor Frontend" para quem procura backend) não entra só por ser
     * de desenvolvedor. Título sem área declarada entra pelo cargo genérico
     * ("Desenvolvedor de Software"). Sem área no perfil, vale o cargo genérico.
     */
    private static boolean roleMatches(List<String> targetTitles, String jobTitle) {
        String wanted = normalize(String.join(" ", targetTitles));
        String offered = normalize(jobTitle);
        Set<String> wantedAreas = areasIn(wanted);
        Set<String> offeredAreas = areasIn(offered);
        if (!wantedAreas.isEmpty()) {
            // Full stack cobre back e front, e quem procura full stack aceita os dois lados.
            boolean fullStackCovers = offeredAreas.contains("fullstack")
                    && (wantedAreas.contains("backend") || wantedAreas.contains("frontend"))
                    || wantedAreas.contains("fullstack")
                            && (offeredAreas.contains("backend") || offeredAreas.contains("frontend"));
            if (fullStackCovers || offeredAreas.stream().anyMatch(wantedAreas::contains)) {
                return true;
            }
            return offeredAreas.isEmpty() && isDeveloperRole(offered);
        }
        return isDeveloperRole(wanted) && isDeveloperRole(offered);
    }

    private static Set<String> areasIn(String normalized) {
        Set<String> words = wordsOf(normalized);
        return AREAS.entrySet().stream()
                .filter(area -> area.getValue().stream()
                        .anyMatch(variant -> variant.contains(" ")
                                ? normalized.contains(variant)
                                : words.contains(variant)))
                .map(Map.Entry::getKey)
                .collect(Collectors.toSet());
    }

    private static boolean isDeveloperRole(String normalized) {
        return wordsOf(normalized).stream().anyMatch(DEVELOPER_WORDS::contains)
                || !areasIn(normalized).isEmpty();
    }

    private static Set<String> wordsOf(String normalized) {
        return Stream.of(normalized.split("[^a-z0-9]+")).filter(word -> !word.isEmpty()).collect(Collectors.toSet());
    }

    private static String normalize(String text) {
        String plain = Normalizer.normalize(text == null ? "" : text, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replace('-', ' ');
        return " " + plain.replaceAll("\\s+", " ").strip() + " ";
    }
}
