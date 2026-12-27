package br.com.radar.notification.application;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.notification.domain.MatchedJob;
import br.com.radar.notification.domain.NotificationChannel;
import br.com.radar.notification.domain.WhatsAppDeliveryException;
import br.com.radar.notification.domain.WhatsAppRepository;
import br.com.radar.notification.domain.WhatsAppSender;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Canal WhatsApp da rodada diária: só entra quem ligou, consentiu e confirmou
 * o número. Uma mensagem por rodada, com o mesmo cursor dos outros canais
 * para não repetir vaga já avisada.
 */
@Component
class WhatsAppChannel implements NotificationChannel {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppChannel.class);
    private static final int TITLES_SHOWN = 3;
    private static final int MAX_TITLES_CHARS = 300;

    private final WhatsAppRepository subscriptions;
    private final UserRepository users;
    private final WhatsAppSender sender;

    WhatsAppChannel(WhatsAppRepository subscriptions, UserRepository users, WhatsAppSender sender) {
        this.subscriptions = subscriptions;
        this.users = users;
        this.sender = sender;
    }

    @Override
    public List<User> recipients() {
        // Sem o provedor configurado o canal não está ativo: entrar na rodada
        // só faria o digest falhar todo dia para quem ligou o WhatsApp.
        if (!sender.isConfigured()) {
            return List.of();
        }
        return subscriptions.findActiveUserIds().stream().map(users::findById).flatMap(Optional::stream).toList();
    }

    @Override
    public Optional<Instant> lastSentAt(User user) {
        return subscriptions.findLastSentAt(user.id());
    }

    @Override
    public void send(User user, List<MatchedJob> matches) {
        deliver(() -> sender.sendMatches(activePhone(user), matches.size(), titles(matches)));
    }

    @Override
    public void sendSummary(User user) {
        deliver(() -> sender.sendSummary(activePhone(user)));
    }

    /**
     * Canal pago não trava a rodada nem repete de hora em hora: se o envio
     * falhar (inclusive sem saber se saiu), o dia deste canal é dado por
     * encerrado e os outros canais seguem. Amanhã a rodada tenta de novo
     * com as vagas novas; nada é cobrado duas vezes pelo mesmo aviso.
     */
    private void deliver(Runnable send) {
        try {
            send.run();
        } catch (WhatsAppDeliveryException e) {
            log.warn("Aviso pelo WhatsApp não saiu nesta rodada: {}", e.reason());
        }
    }

    @Override
    public boolean requiresScheduleWindow() {
        return true;
    }

    @Override
    public void markSent(User user, Instant sentAt) {
        subscriptions.markSent(user.id(), sentAt);
    }

    /** A permissão é conferida de novo no envio: revogar entre a lista e a rodada vale. */
    private String activePhone(User user) {
        return subscriptions.findByUser(user.id())
                .filter(subscription -> subscription.isActive())
                .map(subscription -> subscription.phone())
                .orElseThrow(() -> new WhatsAppDeliveryException(WhatsAppDeliveryException.Reason.UNAVAILABLE));
    }

    /** Título de vaga é dado de fora: sem quebra de linha nem tamanho sem teto no parâmetro do modelo. */
    private static String titles(List<MatchedJob> matches) {
        String joined = matches.stream()
                .limit(TITLES_SHOWN)
                .map(match -> match.job().title().replaceAll("https?://\\S+", "").replaceAll("\\s+", " ").strip())
                .collect(Collectors.joining(", "));
        String safe = joined.isBlank() ? "vaga nova" : joined;
        return safe.length() <= MAX_TITLES_CHARS ? safe
                : safe.substring(0, safe.offsetByCodePoints(0, Math.min(MAX_TITLES_CHARS, safe.codePointCount(0, safe.length())))).strip();
    }
}
