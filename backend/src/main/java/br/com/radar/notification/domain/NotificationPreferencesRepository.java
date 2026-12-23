package br.com.radar.notification.domain;

import java.util.Optional;
import java.util.UUID;

public interface NotificationPreferencesRepository {

    Optional<NotificationPreferences> findByUser(UUID userId);

    void save(UUID userId, NotificationPreferences preferences);
}
