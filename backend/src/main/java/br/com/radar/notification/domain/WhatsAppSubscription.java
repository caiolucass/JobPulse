package br.com.radar.notification.domain;

import java.time.Instant;
import java.util.UUID;

/**
 * O número que a pessoa liberou para receber avisos, e em que pé está a permissão.
 * Pendente ainda não recebe nada: falta confirmar o código enviado àquele número.
 */
public record WhatsAppSubscription(
        UUID userId,
        String phone,
        String status,
        Instant consentAt,
        String consentVersion,
        Instant verifiedAt,
        String codeHash,
        Instant codeExpiresAt,
        int codeAttempts,
        Instant lastSentAt) {

    public static final String PENDING = "pending";
    public static final String ACTIVE = "active";
    public static final String REVOKED = "revoked";

    public boolean isActive() {
        return ACTIVE.equals(status) && verifiedAt != null;
    }

    public boolean isPending() {
        return PENDING.equals(status);
    }
}
