package br.com.radar.notification.infrastructure;

import br.com.radar.notification.domain.PushSubscription;
import br.com.radar.notification.domain.PushSubscriptionRepository;
import br.com.radar.shared.security.Encryptor;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
class JdbcPushSubscriptionRepository implements PushSubscriptionRepository {

    private static final int MAX_DEVICES = 10;

    private final JdbcClient jdbc;
    private final Encryptor encryptor;

    JdbcPushSubscriptionRepository(JdbcClient jdbc, Encryptor encryptor) {
        this.jdbc = jdbc;
        this.encryptor = encryptor;
    }

    /**
     * Se outra conta entrou no mesmo aparelho, ele passa a ser só dela — mas só com as mesmas chaves da
     * inscrição atual, que provam ser o mesmo navegador. Conhecer só o endereço não rouba o aparelho.
     */
    @Override
    @Transactional
    public void save(UUID userId, PushSubscription subscription) {
        String id = idOf(subscription.endpoint());
        var current = jdbc.sql("select user_id, content from push_subscription where id = :id").param("id", id)
                .query((row, number) -> new Object[] {row.getObject(1, UUID.class), row.getBytes(2)}).optional();
        if (current.isPresent() && !current.get()[0].equals(userId) && !sameKeys((UUID) current.get()[0], (byte[]) current.get()[1], subscription)) {
            return;
        }
        jdbc.sql("""
                insert into push_subscription (id, user_id, content) values (:id, :user, :content)
                on conflict (id) do update set content = excluded.content, user_id = excluded.user_id,
                  last_sent_at = case when push_subscription.user_id = excluded.user_id then push_subscription.last_sent_at end
                """)
                .param("id", id).param("user", userId).param("content", encrypt(userId, subscription)).update();
        jdbc.sql("""
                delete from push_subscription where user_id = :user and id not in
                  (select id from push_subscription where user_id = :user order by created_at desc limit :max)
                """)
                .param("user", userId).param("max", MAX_DEVICES).update();
    }

    @Override
    public void delete(UUID userId, String endpoint) {
        jdbc.sql("delete from push_subscription where user_id = :user and id = :id").param("user", userId).param("id", idOf(endpoint)).update();
    }

    @Override
    public void deleteAll(UUID userId) {
        jdbc.sql("delete from push_subscription where user_id = :user").param("user", userId).update();
    }

    @Override
    public List<PushSubscription> findByUser(UUID userId) {
        return jdbc.sql("select content from push_subscription where user_id = :user order by created_at").param("user", userId)
                .query(byte[].class).list().stream().map(content -> decrypt(userId, content)).toList();
    }

    @Override
    public List<UUID> findUserIds() {
        return jdbc.sql("select distinct user_id from push_subscription").query(UUID.class).list();
    }

    @Override
    public Optional<Instant> findLastSentAt(UUID userId) {
        return jdbc.sql("select last_sent_at from push_subscription where user_id = :user and last_sent_at is not null order by last_sent_at desc limit 1")
                .param("user", userId).query((row, number) -> row.getObject(1, OffsetDateTime.class).toInstant()).optional();
    }

    @Override
    public void markSent(UUID userId, Instant sentAt) {
        jdbc.sql("update push_subscription set last_sent_at = :at where user_id = :user").param("at", sentAt.atOffset(ZoneOffset.UTC)).param("user", userId).update();
    }

    private boolean sameKeys(UUID owner, byte[] content, PushSubscription subscription) {
        try {
            PushSubscription existing = decrypt(owner, content);
            return MessageDigest.isEqual(existing.publicKey(), subscription.publicKey())
                    && MessageDigest.isEqual(existing.authSecret(), subscription.authSecret());
        } catch (RuntimeException e) {
            return false;
        }
    }

    private byte[] encrypt(UUID userId, PushSubscription subscription) {
        byte[] endpoint = subscription.endpoint().getBytes(StandardCharsets.UTF_8);
        byte[] plain = ByteBuffer.allocate(plainLength(endpoint.length))
                .put(subscription.publicKey()).put(subscription.authSecret()).put(endpoint).array();
        return encryptor.encrypt(plain, contextOf(userId));
    }

    /** O tamanho vem do endereço que a pessoa mandou: soma que estoura é recusada, nunca vira buffer menor. */
    static int plainLength(int endpointLength) {
        try {
            if (endpointLength < 0) {
                throw new IllegalArgumentException("Inscrição de push inválida");
            }
            return Math.addExact(Math.addExact(PushSubscription.PUBLIC_KEY_BYTES, PushSubscription.AUTH_SECRET_BYTES), endpointLength);
        } catch (ArithmeticException e) {
            throw new IllegalArgumentException("Inscrição de push inválida");
        }
    }

    private PushSubscription decrypt(UUID userId, byte[] content) {
        ByteBuffer plain = ByteBuffer.wrap(encryptor.decrypt(content, contextOf(userId)));
        byte[] publicKey = new byte[PushSubscription.PUBLIC_KEY_BYTES];
        byte[] authSecret = new byte[PushSubscription.AUTH_SECRET_BYTES];
        plain.get(publicKey).get(authSecret);
        return new PushSubscription(StandardCharsets.UTF_8.decode(plain).toString(), publicKey, authSecret);
    }

    private static String contextOf(UUID userId) {
        return "push:" + userId;
    }

    private static String idOf(String endpoint) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(endpoint.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
