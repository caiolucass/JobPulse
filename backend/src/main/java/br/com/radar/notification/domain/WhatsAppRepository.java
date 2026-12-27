package br.com.radar.notification.domain;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WhatsAppRepository {

    Optional<WhatsAppSubscription> findByUser(UUID userId);

    /** Só quem confirmou o número e não revogou. */
    List<UUID> findActiveUserIds();

    Optional<Instant> findLastSentAt(UUID userId);

    /** Guarda a permissão pendente, substituindo qualquer número anterior da conta. */
    void savePending(UUID userId, String phone, String codeHash, Instant codeExpiresAt, Instant consentAt, String consentVersion);

    void registerFailedAttempt(UUID userId);

    /**
     * Liga o canal só se o pendente ainda for exatamente este código, dentro do
     * prazo: uma troca de número em paralelo não ativa número nunca confirmado.
     * Desliga o mesmo número em qualquer outra conta. Devolve se ligou.
     */
    boolean activate(UUID userId, String codeHash, Instant verifiedAt);

    /** Quem respondeu PARAR fica um tempo sem receber código de novo, de conta nenhuma. */
    boolean isSuppressed(String phone, Instant since);

    /**
     * Reserva atomicamente uma vaga do teto de códigos deste número somando
     * todas as contas, contando a tentativa antes do envio: pedidos paralelos
     * não furam o teto e envio que falha também conta. Devolve se reservou.
     */
    boolean tryReserveVerification(String phone, Instant since, int max, Instant now);

    void revoke(UUID userId);

    /** A pessoa respondeu PARAR no próprio WhatsApp: desliga onde aquele número estiver. */
    void revokeByPhone(String phone);

    void markSent(UUID userId, Instant sentAt);
}
