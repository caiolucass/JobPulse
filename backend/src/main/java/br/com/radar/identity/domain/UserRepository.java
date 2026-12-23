package br.com.radar.identity.domain;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository {

    User findOrCreate(String email, String name);

    Optional<User> findById(UUID id);

    Optional<User> findByEmail(String email);

    Optional<User> findByUnsubscribeToken(UUID token);

    List<User> findDigestSubscribers();

    void changeDigestSubscription(UUID id, boolean active);

    void markDigestSent(UUID id, Instant sentAt);

    /** Sessões abertas antes deste instante deixam de valer. */
    void invalidateSessions(UUID id, Instant openedBefore);

    void recordSignIn(UUID id, String provider, String device);

    List<SignIn> findRecentSignIns(UUID id);

    /** Apaga a conta e tudo o que é dela. */
    void delete(UUID id);
}
