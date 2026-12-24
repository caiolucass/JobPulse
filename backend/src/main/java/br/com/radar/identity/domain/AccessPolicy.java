package br.com.radar.identity.domain;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

/**
 * Quem pode entrar e por quanto tempo.
 *
 * <p>A lista da configuração é a reserva: vale sempre, para o dono nunca ficar trancado fora, e o primeiro
 * e-mail dela é o dono, único que gerencia a lista. Os demais e-mails liberados moram no banco e são
 * incluídos e removidos pelo dono dentro do app. Lista vazia não libera ninguém.
 */
public class AccessPolicy {

    private static final Duration MAX_SESSION_AGE = Duration.ofDays(30);

    private final List<String> bootstrapEmails;
    private final Set<String> bootstrap;
    private final AllowedEmailRepository stored;

    public AccessPolicy(Collection<String> bootstrapEmails, AllowedEmailRepository stored) {
        LinkedHashSet<String> normalized = new LinkedHashSet<>();
        bootstrapEmails.stream().map(AccessPolicy::normalize).filter(email -> !email.isEmpty()).forEach(normalized::add);
        this.bootstrapEmails = List.copyOf(normalized);
        this.bootstrap = Set.copyOf(normalized);
        this.stored = stored;
    }

    public static String normalize(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }

    public boolean allows(String email) {
        String normalized = normalize(email);
        return bootstrap.contains(normalized) || (!normalized.isEmpty() && stored.contains(normalized));
    }

    /** E-mail da reserva: entra sempre e não sai pelo app. */
    public boolean isBootstrap(String email) {
        return bootstrap.contains(normalize(email));
    }

    public List<String> bootstrapEmails() {
        return bootstrapEmails;
    }

    /** O dono é o primeiro e-mail da reserva. Sem reserva, ninguém gerencia a lista. */
    public Optional<String> owner() {
        return bootstrapEmails.stream().findFirst();
    }

    public boolean isOwner(String email) {
        return owner().map(owner -> owner.equals(normalize(email))).orElse(false);
    }

    /** O dono da instalação é o administrador; qualquer outra conta liberada é usuário comum. */
    public boolean isAdmin(String email) {
        return isOwner(email);
    }

    public String role(String email) {
        return isAdmin(email) ? "admin" : "user";
    }

    /** Sair da lista ou encerrar as sessões vale na hora, sem esperar a sessão vencer. */
    public boolean isSessionValid(User user, Instant signedInAt, Instant now) {
        return allows(user.email()) && !signedInAt.isBefore(user.sessionsValidSince()) && signedInAt.isAfter(now.minus(MAX_SESSION_AGE));
    }
}
