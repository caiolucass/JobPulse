package br.com.radar.identity.infrastructure;

import br.com.radar.identity.domain.SignIn;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.User.DigestSubscription;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.shared.cache.CacheStore;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/**
 * A conta é lida em todo pedido, por isso fica no cache.
 *
 * <p>Leitura é cache-aside; mudança é write-through. O cache é gravado dentro da transação, com a linha da conta travada
 * pelo update: duas mudanças simultâneas chegam ao cache na mesma ordem em que chegam ao banco. Assim, "sair de todos os
 * aparelhos" vale na hora em todas as instâncias.
 */
@Repository
@Primary
class CachedUserRepository implements UserRepository {

    private static final Duration TIME_TO_LIVE = Duration.ofMinutes(5);

    /** Sem conta, guarda a ausência: um pedido atrasado não traz de volta quem foi apagado. */
    record CachedUser(boolean exists, UUID id, String email, Instant sessionsValidSince, boolean digestActive, Instant digestSentAt, UUID unsubscribeToken) {

        static final CachedUser DELETED = new CachedUser(false, null, null, null, false, null, null);

        static CachedUser of(User user) {
            DigestSubscription digest = user.digest();
            return new CachedUser(true, user.id(), user.email(), user.sessionsValidSince(), digest.active(), digest.lastSentAt().orElse(null), digest.unsubscribeToken());
        }

        Optional<User> toUser() {
            return exists
                    ? Optional.of(new User(id, email, sessionsValidSince, new DigestSubscription(digestActive, Optional.ofNullable(digestSentAt), unsubscribeToken)))
                    : Optional.empty();
        }
    }

    private final JdbcUserRepository source;
    private final CacheStore cache;

    CachedUserRepository(JdbcUserRepository source, CacheStore cache) {
        this.source = source;
        this.cache = cache;
    }

    @Override
    public Optional<User> findById(UUID id) {
        Optional<CachedUser> cached = cache.find(keyOf(id), CachedUser.class);
        if (cached.isPresent()) {
            return cached.get().toUser();
        }
        Optional<User> user = source.findById(id);
        user.ifPresent(found -> cache.fill(keyOf(id), CachedUser.of(found), TIME_TO_LIVE));
        return user;
    }

    @Override
    @Transactional
    public User findOrCreate(String email, String name) {
        User user = source.findOrCreate(email, name);
        cache.put(keyOf(user.id()), CachedUser.of(user), TIME_TO_LIVE);
        return user;
    }

    @Override
    @Transactional
    public void changeDigestSubscription(UUID id, boolean active) {
        source.changeDigestSubscription(id, active);
        writeThrough(id);
    }

    @Override
    @Transactional
    public void markDigestSent(UUID id, Instant sentAt) {
        source.markDigestSent(id, sentAt);
        writeThrough(id);
    }

    @Override
    @Transactional
    public void invalidateSessions(UUID id, Instant openedBefore) {
        source.invalidateSessions(id, openedBefore);
        writeThrough(id);
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        source.delete(id);
        cache.put(keyOf(id), CachedUser.DELETED, TIME_TO_LIVE);
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return source.findByEmail(email);
    }

    @Override
    public Optional<User> findByUnsubscribeToken(UUID token) {
        return source.findByUnsubscribeToken(token);
    }

    @Override
    public List<User> findDigestSubscribers() {
        return source.findDigestSubscribers();
    }

    @Override
    public void recordSignIn(UUID id, String provider, String device) {
        source.recordSignIn(id, provider, device);
    }

    @Override
    public List<SignIn> findRecentSignIns(UUID id) {
        return source.findRecentSignIns(id);
    }

    private void writeThrough(UUID id) {
        source.findById(id).ifPresent(user -> cache.put(keyOf(id), CachedUser.of(user), TIME_TO_LIVE));
    }

    private static String keyOf(UUID id) {
        return "user:" + id;
    }
}
