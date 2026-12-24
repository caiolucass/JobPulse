package br.com.radar.notification.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificationPreferencesRepository {

    Optional<NotificationPreferences> findByUser(UUID userId);

    void save(UUID userId, NotificationPreferences preferences);

    /** Quem já escolheu tipos/horário: a rodada parte daqui, canal é só entrega. */
    List<UUID> findUserIds();
}
