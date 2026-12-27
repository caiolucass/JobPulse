package br.com.radar.notification.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.radar.notification.application.WhatsAppService.Failure;
import br.com.radar.notification.application.WhatsAppService.WhatsAppException;
import br.com.radar.notification.domain.WhatsAppPhone;
import br.com.radar.notification.domain.WhatsAppRepository;
import br.com.radar.notification.domain.WhatsAppSender;
import br.com.radar.notification.domain.WhatsAppSubscription;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class WhatsAppServiceTest {

    private static final UUID USER = UUID.randomUUID();
    private static final String PHONE = "(11) 98765-4321";

    private final FakeRepository repository = new FakeRepository();
    private final FakeSender sender = new FakeSender();
    private final WhatsAppService service = new WhatsAppService(repository, sender);

    @Test
    void semConsentimentoExplicitoNaoEnviaCodigoNemGuardaNumero() {
        assertThatThrownBy(() -> service.optIn(USER, PHONE, false))
                .isInstanceOf(WhatsAppException.class)
                .extracting(e -> ((WhatsAppException) e).failure()).isEqualTo(Failure.CONSENT_REQUIRED);
        assertThat(sender.codes).isEmpty();
        assertThat(repository.findByUser(USER)).isEmpty();
    }

    @Test
    void semProvedorConfiguradoCanalFicaIndisponivel() {
        sender.configured = false;
        assertThat(service.status(USER).available()).isFalse();
        assertThatThrownBy(() -> service.optIn(USER, PHONE, true))
                .extracting(e -> ((WhatsAppException) e).failure()).isEqualTo(Failure.UNAVAILABLE);
    }

    @Test
    void numeroInvalidoEhRecusado() {
        assertThatThrownBy(() -> service.optIn(USER, "(11) 3456-7890", true))
                .extracting(e -> ((WhatsAppException) e).failure()).isEqualTo(Failure.PHONE_INVALID);
        assertThat(sender.codes).isEmpty();
    }

    @Test
    void soLigaDepoisDoCodigoCerto() {
        var pending = service.optIn(USER, PHONE, true);
        assertThat(pending.status()).isEqualTo("pending");
        assertThat(pending.maskedPhone()).isEqualTo("+55 •• •••••-4321");
        assertThat(repository.findActiveUserIds()).as("pendente não recebe aviso").isEmpty();

        assertThatThrownBy(() -> service.verify(USER, "000000".equals(sender.codes.getFirst()) ? "111111" : "000000"))
                .extracting(e -> ((WhatsAppException) e).failure()).isEqualTo(Failure.CODE_INVALID);
        assertThat(repository.findActiveUserIds()).isEmpty();

        var active = service.verify(USER, sender.codes.getFirst());
        assertThat(active.status()).isEqualTo("active");
        assertThat(repository.findActiveUserIds()).containsExactly(USER);
    }

    @Test
    void codigoExpiradoNaoLiga() {
        service.optIn(USER, PHONE, true);
        repository.expire(USER);
        assertThatThrownBy(() -> service.verify(USER, sender.codes.getFirst()))
                .extracting(e -> ((WhatsAppException) e).failure()).isEqualTo(Failure.CODE_INVALID);
        assertThat(repository.findActiveUserIds()).isEmpty();
    }

    @Test
    void revogarValeNaHoraEAquiOuPeloParar() {
        service.optIn(USER, PHONE, true);
        service.verify(USER, sender.codes.getFirst());
        service.revokeByPhone("5511987654321");
        assertThat(service.status(USER).status()).isEqualTo("revoked");
        assertThat(repository.findActiveUserIds()).isEmpty();
    }

    @Test
    void depoisDoPararNaoMandaCodigoDeNovo() {
        service.optIn(USER, PHONE, true);
        service.verify(USER, sender.codes.getFirst());
        service.revokeByPhone("5511987654321");
        assertThatThrownBy(() -> service.optIn(USER, PHONE, true))
                .extracting(e -> ((WhatsAppException) e).failure()).isEqualTo(Failure.TOO_MANY_CODES);
    }

    @Test
    void tetoDeCodigosPorNumeroSomandoContas() {
        service.optIn(USER, PHONE, true);
        service.resend(USER);
        service.resend(USER);
        assertThatThrownBy(() -> service.resend(USER))
                .extracting(e -> ((WhatsAppException) e).failure()).isEqualTo(Failure.TOO_MANY_CODES);
        assertThat(sender.codes).hasSize(3);
    }

    @Test
    void normalizaNumeroBrasileiroEInternacional() {
        assertThat(WhatsAppPhone.normalize("(11) 98765-4321")).contains("5511987654321");
        assertThat(WhatsAppPhone.normalize("+55 11 98765-4321")).contains("5511987654321");
        assertThat(WhatsAppPhone.normalize("+1 415 555 0132")).contains("14155550132");
        assertThat(WhatsAppPhone.normalize("(11) 3456-7890")).as("fixo não recebe WhatsApp").isEmpty();
        assertThat(WhatsAppPhone.normalize("123")).isEmpty();
    }

    private static class FakeSender implements WhatsAppSender {
        boolean configured = true;
        final List<String> codes = new java.util.ArrayList<>();

        public boolean isConfigured() { return configured; }
        public void sendVerification(String phone, String code) { codes.add(code); }
        public void sendMatches(String phone, int count, String titles) {}
        public void sendSummary(String phone) {}
    }

    private static class FakeRepository implements WhatsAppRepository {
        private final Map<UUID, WhatsAppSubscription> byUser = new HashMap<>();
        private final java.util.Set<String> suppressed = new java.util.HashSet<>();
        private final Map<String, Integer> verifications = new HashMap<>();

        void expire(UUID userId) {
            var current = byUser.get(userId);
            byUser.put(userId, new WhatsAppSubscription(userId, current.phone(), current.status(), current.consentAt(), current.consentVersion(),
                    null, current.codeHash(), Instant.now().minusSeconds(1), current.codeAttempts(), null));
        }

        public Optional<WhatsAppSubscription> findByUser(UUID userId) { return Optional.ofNullable(byUser.get(userId)); }

        public List<UUID> findActiveUserIds() {
            return byUser.values().stream().filter(WhatsAppSubscription::isActive).map(WhatsAppSubscription::userId).toList();
        }

        public Optional<Instant> findLastSentAt(UUID userId) {
            return findByUser(userId).map(WhatsAppSubscription::lastSentAt);
        }

        public void savePending(UUID userId, String phone, String codeHash, Instant expires, Instant consentAt, String version) {
            byUser.put(userId, new WhatsAppSubscription(userId, phone, "pending", consentAt, version, null, codeHash, expires, 0, null));
        }

        public void registerFailedAttempt(UUID userId) {
            var current = byUser.get(userId);
            if (current != null) {
                byUser.put(userId, new WhatsAppSubscription(userId, current.phone(), current.status(), current.consentAt(),
                        current.consentVersion(), current.verifiedAt(), current.codeHash(), current.codeExpiresAt(), current.codeAttempts() + 1, current.lastSentAt()));
            }
        }

        public boolean activate(UUID userId, String codeHash, Instant verifiedAt) {
            var current = byUser.get(userId);
            if (current == null || !current.isPending() || !codeHash.equals(current.codeHash())) return false;
            byUser.put(userId, new WhatsAppSubscription(userId, current.phone(), "active", current.consentAt(),
                    current.consentVersion(), verifiedAt, null, null, current.codeAttempts(), current.lastSentAt()));
            return true;
        }

        public boolean isSuppressed(String phone, Instant since) { return suppressed.contains(phone); }
        public synchronized boolean tryReserveVerification(String phone, Instant since, int max, Instant now) {
            if (verifications.getOrDefault(phone, 0) >= max) return false;
            verifications.merge(phone, 1, Integer::sum);
            return true;
        }

        public void revoke(UUID userId) {
            var current = byUser.get(userId);
            if (current != null) {
                byUser.put(userId, new WhatsAppSubscription(userId, "", "revoked", current.consentAt(),
                        current.consentVersion(), current.verifiedAt(), null, null, current.codeAttempts(), current.lastSentAt()));
            }
        }

        public void revokeByPhone(String phone) {
            suppressed.add(phone);
            byUser.values().stream().filter(s -> s.phone().equals(phone)).map(WhatsAppSubscription::userId).toList()
                    .forEach(this::revoke);
        }

        public void markSent(UUID userId, Instant sentAt) {}
    }
}
