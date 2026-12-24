package br.com.radar.notification.application;

import br.com.radar.notification.domain.NotificationHistoryRepository;
import br.com.radar.notification.domain.UserNotification;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** A central de notificações da conta: o que o servidor avisou, lido ou não. */
@Service
public class NotificationCenterService {

    public record Center(List<UserNotification> notifications, int unread) {}

    private static final Logger log = LoggerFactory.getLogger(NotificationCenterService.class);
    private static final int MAX_SHOWN = 100;

    private final NotificationHistoryRepository history;

    public NotificationCenterService(NotificationHistoryRepository history) {
        this.history = history;
    }

    public Center center(UUID userId) {
        List<UserNotification> notifications = history.findByUser(userId, MAX_SHOWN);
        int unread = (int) notifications.stream().filter(notification -> !notification.read()).count();
        return new Center(notifications, unread);
    }

    /** @return false quando o aviso não é desta conta */
    public boolean markRead(UUID userId, UUID notificationId) {
        return history.markRead(userId, notificationId);
    }

    public void markAllRead(UUID userId) {
        history.markAllRead(userId);
    }

    /** @return false quando o aviso não é desta conta */
    public boolean delete(UUID userId, UUID notificationId) {
        return history.delete(userId, notificationId);
    }

    public void deleteAll(UUID userId) {
        history.deleteAll(userId);
    }

    /**
     * Grava no histórico o que acabou de ser enviado. Se gravar falhar, o envio
     * continua valendo: o histórico é apoio, não pode derrubar o aviso.
     */
    public void record(UUID userId, String title, String body, String route) {
        try {
            history.save(userId, new UserNotification(UUID.randomUUID(), title, body, route, Instant.now(), null));
        } catch (RuntimeException e) {
            log.error("Não deu para guardar o aviso no histórico: {}", e.getClass().getName());
        }
    }
}
