package br.com.radar.identity.domain;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Uma conta. O e-mail confirmado é a identidade: Google e LinkedIn levam ao mesmo lugar. */
public record User(UUID id, String email, Instant sessionsValidSince, DigestSubscription digest) {

    /** Preferência do e-mail diário. O token só serve para cancelar. */
    public record DigestSubscription(boolean active, Optional<Instant> lastSentAt, UUID unsubscribeToken) {}
}
