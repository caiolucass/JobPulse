package br.com.radar.jobs.domain;

import java.util.Optional;
import java.util.regex.Pattern;

/** Endereço de um item dentro da conta, como "vagas/abc". Os nomes fazem parte do formato gravado pelo app. */
public record DocumentPath(String value) {

    public static final String JOBS = "vagas/";
    public static final String ALERTS = "avisos/";
    private static final Pattern VALID = Pattern.compile("config/perfil|(vagas|curriculos|candidaturas|avisos)/[a-z0-9-]{1,120}");
    public static final DocumentPath PROFILE = new DocumentPath("config/perfil");

    public DocumentPath {
        if (!isValid(value)) {
            throw new IllegalArgumentException("Caminho inválido");
        }
    }

    public static Optional<DocumentPath> parse(String value) {
        return isValid(value) ? Optional.of(new DocumentPath(value)) : Optional.empty();
    }

    private static boolean isValid(String value) {
        return value != null && VALID.matcher(value).matches();
    }

    public boolean isJob() {
        return value.startsWith(JOBS);
    }

    /** Vagas e avisos são anúncios públicos; o resto é sobre a pessoa e vai cifrado. */
    public boolean isPersonal() {
        return !isJob() && !value.startsWith(ALERTS);
    }
}
