package br.com.radar.notification.domain;

import java.util.List;
import java.util.UUID;

/** O histórico de avisos de cada conta. Toda consulta é só da conta pedida. */
public interface NotificationHistoryRepository {

    void save(UUID userId, UserNotification notification);

    /** Do mais novo para o mais velho. */
    List<UserNotification> findByUser(UUID userId, int limit);

    /** @return false quando não existe aviso com esse id nesta conta */
    boolean markRead(UUID userId, UUID notificationId);

    void markAllRead(UUID userId);

    /** @return false quando não existe aviso com esse id nesta conta */
    boolean delete(UUID userId, UUID notificationId);

    /** Apaga só o histórico desta conta. */
    void deleteAll(UUID userId);
}
