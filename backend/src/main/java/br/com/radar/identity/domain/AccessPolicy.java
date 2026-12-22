package br.com.radar.identity.domain;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/** Quem pode entrar e por quanto tempo. Lista vazia não libera ninguém. */
public class AccessPolicy {

    private static final Duration MAX_SESSION_AGE = Duration.ofDays(30);

    private final Set<String> allowedEmails;

    public AccessPolicy(Collection<String> allowedEmails) {
        this.allowedEmails = allowedEmails.stream().map(AccessPolicy::normalize).filter(email -> !email.isEmpty()).collect(Collectors.toUnmodifiableSet());
    }

    public static String normalize(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }

    public boolean allows(String email) {
        return allowedEmails.contains(normalize(email));
    }

    /** Sair da lista ou encerrar as sessões vale na hora, sem esperar a sessão vencer. */
    public boolean isSessionValid(User user, Instant signedInAt, Instant now) {
        return allows(user.email()) && !signedInAt.isBefore(user.sessionsValidSince()) && signedInAt.isAfter(now.minus(MAX_SESSION_AGE));
    }
}
