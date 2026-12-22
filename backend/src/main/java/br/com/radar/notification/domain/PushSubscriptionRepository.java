package br.com.radar.notification.domain;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PushSubscriptionRepository {

    void save(UUID userId, PushSubscription subscription);

    void delete(UUID userId, String endpoint);

    void deleteAll(UUID userId);

    List<PushSubscription> findByUser(UUID userId);

    List<UUID> findUserIds();

    Optional<Instant> findLastSentAt(UUID userId);

    void markSent(UUID userId, Instant sentAt);
}
