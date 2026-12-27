package br.com.radar.notification.domain;

import br.com.radar.identity.domain.User;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** Um jeito de avisar. Cada canal sabe quem o ligou e até quando já avisou: a falha de um não afeta o outro. */
public interface NotificationChannel {

    List<User> recipients();

    Optional<Instant> lastSentAt(User user);

    void send(User user, List<MatchedJob> matches);

    /** Resumo do dia quando nada novo combinou, para quem ligou esse tipo. */
    void sendSummary(User user);

    void markSent(User user, Instant sentAt);

    /**
     * Canal pago com janela prometida no consentimento (WhatsApp): fora de
     * dia útil/hora escolhida ele espera a próxima rodada, sem avançar o
     * cursor nem travar os outros canais.
     */
    default boolean requiresScheduleWindow() {
        return false;
    }
}
