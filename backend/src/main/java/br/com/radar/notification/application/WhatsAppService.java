package br.com.radar.notification.application;

import br.com.radar.notification.domain.WhatsAppDeliveryException;
import br.com.radar.notification.domain.WhatsAppPhone;
import br.com.radar.notification.domain.WhatsAppRepository;
import br.com.radar.notification.domain.WhatsAppSender;
import br.com.radar.notification.domain.WhatsAppSubscription;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Permissão para avisar pelo WhatsApp: a pessoa informa o número, marca o
 * consentimento e confirma um código enviado àquele número. Sem os três
 * passos, nada sai por este canal. Revogar vale na hora, aqui ou respondendo
 * PARAR no próprio WhatsApp.
 */
@Service
public class WhatsAppService {

    /** Versão do texto de consentimento mostrado na tela quando a pessoa aceitou. */
    static final String CONSENT_VERSION = "2026-12-27";
    static final Duration CODE_VALIDITY = Duration.ofMinutes(10);
    static final int MAX_CODE_ATTEMPTS = 5;
    /** Teto de códigos para o mesmo número, somando contas: código para terceiro é spam e custo. */
    static final int MAX_CODES_PER_NUMBER_PER_DAY = 3;
    /** Depois do PARAR, o número fica este tempo sem receber código de novo. */
    static final Duration OPT_OUT_COOLDOWN = Duration.ofDays(7);

    public enum Failure { UNAVAILABLE, CONSENT_REQUIRED, PHONE_INVALID, CODE_INVALID, TOO_MANY_CODES }

    public static class WhatsAppException extends RuntimeException {
        private final Failure failure;

        WhatsAppException(Failure failure) {
            super("WhatsApp: " + failure);
            this.failure = failure;
        }

        public Failure failure() {
            return failure;
        }
    }

    /** O que a tela pode saber: se o canal existe neste servidor, o estado e o número mascarado. */
    public record Status(boolean available, String status, String maskedPhone) {}

    private final WhatsAppRepository subscriptions;
    private final WhatsAppSender sender;
    private final SecureRandom random = new SecureRandom();

    WhatsAppService(WhatsAppRepository subscriptions, WhatsAppSender sender) {
        this.subscriptions = subscriptions;
        this.sender = sender;
    }

    public boolean isAvailable() {
        return sender.isConfigured();
    }

    public Status status(UUID userId) {
        Optional<WhatsAppSubscription> current = subscriptions.findByUser(userId);
        return new Status(
                sender.isConfigured(),
                current.map(WhatsAppSubscription::status).orElse("off"),
                current.filter(subscription -> subscription.isActive() || subscription.isPending())
                        .map(subscription -> WhatsAppPhone.masked(subscription.phone())).orElse(""));
    }

    /**
     * Primeiro passo do opt-in. O consentimento precisa vir marcado, de forma
     * explícita; o código enviado ao número é a prova de que ele é da pessoa.
     */
    public Status optIn(UUID userId, String rawPhone, boolean consent) {
        if (!sender.isConfigured()) {
            throw new WhatsAppException(Failure.UNAVAILABLE);
        }
        if (!consent) {
            throw new WhatsAppException(Failure.CONSENT_REQUIRED);
        }
        String phone = WhatsAppPhone.normalize(rawPhone)
                .orElseThrow(() -> new WhatsAppException(Failure.PHONE_INVALID));
        Optional<WhatsAppSubscription> current = subscriptions.findByUser(userId);
        if (current.isPresent() && current.get().isActive() && current.get().phone().equals(phone)) {
            return status(userId);
        }
        sendCode(userId, phone, Instant.now(), CONSENT_VERSION);
        return status(userId);
    }

    /** Reenvia o código para o número pendente, com a mesma permissão já registrada. */
    public Status resend(UUID userId) {
        if (!sender.isConfigured()) {
            throw new WhatsAppException(Failure.UNAVAILABLE);
        }
        WhatsAppSubscription pending = subscriptions.findByUser(userId)
                .filter(WhatsAppSubscription::isPending)
                .orElseThrow(() -> new WhatsAppException(Failure.CODE_INVALID));
        sendCode(userId, pending.phone(), pending.consentAt(),
                pending.consentVersion() == null ? CONSENT_VERSION : pending.consentVersion());
        return status(userId);
    }

    private void sendCode(UUID userId, String phone, Instant consentAt, String consentVersion) {
        Instant now = Instant.now();
        // A vaga do teto é reservada antes do envio e conta a tentativa,
        // mesmo se o provedor falhar: martelar número de terceiro não sai de graça.
        if (subscriptions.isSuppressed(phone, now.minus(OPT_OUT_COOLDOWN))
                || !subscriptions.tryReserveVerification(
                        phone, now.minus(Duration.ofDays(1)), MAX_CODES_PER_NUMBER_PER_DAY, now)) {
            throw new WhatsAppException(Failure.TOO_MANY_CODES);
        }
        String code = "%06d".formatted(random.nextInt(1_000_000));
        subscriptions.savePending(userId, phone, hash(userId, phone, code), now.plus(CODE_VALIDITY), consentAt, consentVersion);
        try {
            sender.sendVerification(phone, code);
        } catch (WhatsAppDeliveryException e) {
            // Sem código entregue não fica permissão pendurada esperando confirmação.
            subscriptions.revoke(userId);
            throw e;
        }
    }

    /** Segundo passo: o código certo, dentro do prazo, liga o canal. */
    public Status verify(UUID userId, String code) {
        WhatsAppSubscription pending = subscriptions.findByUser(userId)
                .filter(WhatsAppSubscription::isPending)
                .orElseThrow(() -> new WhatsAppException(Failure.CODE_INVALID));
        boolean expired = pending.codeExpiresAt() == null || pending.codeExpiresAt().isBefore(Instant.now());
        boolean tooMany = pending.codeAttempts() >= MAX_CODE_ATTEMPTS;
        String given = code == null ? "" : code.strip();
        boolean matches = pending.codeHash() != null
                && MessageDigest.isEqual(
                        pending.codeHash().getBytes(StandardCharsets.UTF_8),
                        hash(userId, pending.phone(), given).getBytes(StandardCharsets.UTF_8));
        if (expired || tooMany || !matches) {
            subscriptions.registerFailedAttempt(userId);
            throw new WhatsAppException(Failure.CODE_INVALID);
        }
        if (!subscriptions.activate(userId, pending.codeHash(), Instant.now())) {
            subscriptions.registerFailedAttempt(userId);
            throw new WhatsAppException(Failure.CODE_INVALID);
        }
        return status(userId);
    }

    public Status revoke(UUID userId) {
        subscriptions.revoke(userId);
        return status(userId);
    }

    /** Opt-out que chegou pelo próprio WhatsApp (PARAR e afins). */
    public void revokeByPhone(String phone) {
        WhatsAppPhone.normalize(phone).ifPresent(subscriptions::revokeByPhone);
    }

    private static String hash(UUID userId, String phone, String code) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest((userId + ":" + phone + ":" + code).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
