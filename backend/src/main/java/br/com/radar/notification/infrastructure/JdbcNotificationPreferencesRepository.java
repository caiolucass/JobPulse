package br.com.radar.notification.infrastructure;

import br.com.radar.notification.domain.NotificationPreferences;
import br.com.radar.notification.domain.NotificationPreferencesRepository;
import br.com.radar.shared.security.Encryptor;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.json.JsonMapper;

@Repository
class JdbcNotificationPreferencesRepository implements NotificationPreferencesRepository {

    private final JdbcClient jdbc;
    private final JsonMapper json;
    private final Encryptor encryptor;

    JdbcNotificationPreferencesRepository(JdbcClient jdbc, JsonMapper json, Encryptor encryptor) {
        this.jdbc = jdbc;
        this.json = json;
        this.encryptor = encryptor;
    }

    @Override
    public Optional<NotificationPreferences> findByUser(UUID userId) {
        return jdbc.sql("select content from notification_preferences where user_id = :user")
                .param("user", userId)
                .query(byte[].class)
                .optional()
                .map(content -> decrypt(userId, content));
    }

    @Override
    public List<UUID> findUserIds() {
        return jdbc.sql("select user_id from notification_preferences order by updated_at").query(UUID.class).list();
    }

    @Override
    public void save(UUID userId, NotificationPreferences preferences) {
        jdbc.sql("""
                insert into notification_preferences (user_id, content) values (:user, :content)
                on conflict (user_id) do update set content = excluded.content, updated_at = now()
                """)
                .param("user", userId)
                .param("content", encrypt(userId, preferences))
                .update();
    }

    private byte[] encrypt(UUID userId, NotificationPreferences preferences) {
        String plain = json.writeValueAsString(preferences);
        return encryptor.encrypt(plain.getBytes(StandardCharsets.UTF_8), contextOf(userId));
    }

    private NotificationPreferences decrypt(UUID userId, byte[] content) {
        String plain = new String(encryptor.decrypt(content, contextOf(userId)), StandardCharsets.UTF_8);
        return json.readValue(plain, NotificationPreferences.class);
    }

    private static String contextOf(UUID userId) {
        return "notification-preferences:" + userId;
    }
}
