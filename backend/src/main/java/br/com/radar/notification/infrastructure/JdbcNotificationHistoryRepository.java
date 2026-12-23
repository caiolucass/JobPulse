package br.com.radar.notification.infrastructure;

import br.com.radar.notification.domain.NotificationHistoryRepository;
import br.com.radar.notification.domain.UserNotification;
import br.com.radar.shared.security.Encryptor;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

@Repository
class JdbcNotificationHistoryRepository implements NotificationHistoryRepository {

    private record Content(String title, String body, String route) {}

    private record Row(UUID id, byte[] content, OffsetDateTime createdAt, OffsetDateTime readAt) {}

    /** Histórico curto: só as mais recentes ficam. */
    private static final int MAX_KEPT = 100;

    private final JdbcClient jdbc;
    private final JsonMapper json;
    private final Encryptor encryptor;

    JdbcNotificationHistoryRepository(JdbcClient jdbc, JsonMapper json, Encryptor encryptor) {
        this.jdbc = jdbc;
        this.json = json;
        this.encryptor = encryptor;
    }

    @Override
    @Transactional
    public void save(UUID userId, UserNotification notification) {
        jdbc.sql("insert into user_notification (id, user_id, content, created_at) values (:id, :user, :content, :at)")
                .param("id", notification.id()).param("user", userId)
                .param("content", encrypt(userId, notification))
                .param("at", notification.createdAt().atOffset(ZoneOffset.UTC)).update();
        jdbc.sql("""
                delete from user_notification where user_id = :user and id not in
                  (select id from user_notification where user_id = :user order by created_at desc, id desc limit :max)
                """)
                .param("user", userId).param("max", MAX_KEPT).update();
    }

    @Override
    public List<UserNotification> findByUser(UUID userId, int limit) {
        return jdbc.sql("""
                select id, content, created_at, read_at from user_notification
                where user_id = :user order by created_at desc, id desc limit :limit
                """)
                .param("user", userId).param("limit", limit)
                .query(Row.class).list().stream().map(row -> decrypt(userId, row)).toList();
    }

    @Override
    public boolean markRead(UUID userId, UUID notificationId) {
        return jdbc.sql("update user_notification set read_at = coalesce(read_at, now()) where user_id = :user and id = :id")
                .param("user", userId).param("id", notificationId).update() > 0;
    }

    @Override
    public void markAllRead(UUID userId) {
        jdbc.sql("update user_notification set read_at = now() where user_id = :user and read_at is null")
                .param("user", userId).update();
    }

    @Override
    public boolean delete(UUID userId, UUID notificationId) {
        return jdbc.sql("delete from user_notification where user_id = :user and id = :id")
                .param("user", userId).param("id", notificationId).update() > 0;
    }

    @Override
    public void deleteAll(UUID userId) {
        jdbc.sql("delete from user_notification where user_id = :user")
                .param("user", userId).update();
    }

    private byte[] encrypt(UUID userId, UserNotification notification) {
        String plain = json.writeValueAsString(new Content(notification.title(), notification.body(), notification.route()));
        return encryptor.encrypt(plain.getBytes(StandardCharsets.UTF_8), contextOf(userId));
    }

    private UserNotification decrypt(UUID userId, Row row) {
        String plain = new String(encryptor.decrypt(row.content(), contextOf(userId)), StandardCharsets.UTF_8);
        Content content = json.readValue(plain, Content.class);
        return new UserNotification(row.id(), content.title(), content.body(), content.route(),
                row.createdAt().toInstant(), row.readAt() == null ? null : row.readAt().toInstant());
    }

    private static String contextOf(UUID userId) {
        return "notification:" + userId;
    }
}
