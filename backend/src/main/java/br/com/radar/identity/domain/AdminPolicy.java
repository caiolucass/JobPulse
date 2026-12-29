package br.com.radar.identity.domain;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.Locale;
import java.util.Optional;

/**
 * Quem administra a instalação e por quanto tempo uma sessão vale.
 *
 * <p>A entrada é aberta: qualquer e-mail confirmado entra (spec 038). Só o dono é administrador —
 * {@code ADMIN_EMAIL} quando definido; sem ele, o primeiro e-mail da antiga lista
 * {@code ALLOWED_EMAILS}, para a instalação atual não precisar trocar variável. Os demais e-mails
 * da lista antiga não têm efeito. Sem dono configurado, ninguém é administrador.
 */
public class AdminPolicy {

    private static final Duration MAX_SESSION_AGE = Duration.ofDays(30);

    private final String adminEmail;

    public AdminPolicy(String adminEmail, Collection<String> legacyAllowedEmails) {
        String configured = normalize(adminEmail);
        if (configured.isEmpty() && legacyAllowedEmails != null) {
            configured = legacyAllowedEmails.stream().map(AdminPolicy::normalize)
                    .filter(email -> !email.isEmpty()).findFirst().orElse("");
        }
        this.adminEmail = configured;
    }

    public static String normalize(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }

    /** O dono da instalação, se configurado. Nunca sai pelo app para outra conta. */
    public Optional<String> owner() {
        return adminEmail.isEmpty() ? Optional.empty() : Optional.of(adminEmail);
    }

    public boolean isOwner(String email) {
        return !adminEmail.isEmpty() && adminEmail.equals(normalize(email));
    }

    /** O dono é o administrador; qualquer outra conta é usuário comum. */
    public boolean isAdmin(String email) {
        return isOwner(email);
    }

    public String role(String email) {
        return isAdmin(email) ? "admin" : "user";
    }

    /** Encerrar as sessões vale na hora, sem esperar a sessão vencer. */
    public boolean isSessionValid(User user, Instant signedInAt, Instant now) {
        return !signedInAt.isBefore(user.sessionsValidSince()) && signedInAt.isAfter(now.minus(MAX_SESSION_AGE));
    }
}
