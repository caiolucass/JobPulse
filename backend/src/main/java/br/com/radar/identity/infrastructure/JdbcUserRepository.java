package br.com.radar.identity.infrastructure;

import br.com.radar.identity.domain.SignIn;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.User.DigestSubscription;
import br.com.radar.identity.domain.UserRepository;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcUserRepository implements UserRepository {

    private static final String SELECT = "select id, email, sessions_valid_since, digest_active, digest_sent_at, unsubscribe_token from app_user ";

    private final JdbcClient jdbc;

    JdbcUserRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public User findOrCreate(String email, String name) {
        UUID id = jdbc.sql("insert into app_user (email, name) values (:email, :name) on conflict (email) do update set name = excluded.name returning id")
                .param("email", email).param("name", name)
                .query(UUID.class).single();
        return findById(id).orElseThrow();
    }

    @Override
    public Optional<User> findById(UUID id) {
        return jdbc.sql(SELECT + "where id = :id").param("id", id).query(JdbcUserRepository::toUser).optional();
    }

    @Override
    public Optional<User> findByEmail(String email) {
        return jdbc.sql(SELECT + "where email = :email").param("email", email).query(JdbcUserRepository::toUser).optional();
    }

    @Override
    public Optional<User> findByUnsubscribeToken(UUID token) {
        return jdbc.sql(SELECT + "where unsubscribe_token = :token").param("token", token).query(JdbcUserRepository::toUser).optional();
    }

    @Override
    public List<User> findDigestSubscribers() {
        return jdbc.sql(SELECT + "where digest_active order by created_at").query(JdbcUserRepository::toUser).list();
    }

    @Override
    public void changeDigestSubscription(UUID id, boolean active) {
        // Token novo a cada mudança: link de e-mail antigo (usado ou vazado) não vale mais.
        jdbc.sql("update app_user set digest_active = :active, unsubscribe_token = gen_random_uuid() where id = :id")
                .param("active", active).param("id", id).update();
    }

    @Override
    public void markDigestSent(UUID id, Instant sentAt) {
        jdbc.sql("update app_user set digest_sent_at = :at where id = :id").param("at", sentAt.atOffset(ZoneOffset.UTC)).param("id", id).update();
    }

    @Override
    public void invalidateSessions(UUID id, Instant openedBefore) {
        jdbc.sql("update app_user set sessions_valid_since = :at where id = :id").param("at", openedBefore.atOffset(ZoneOffset.UTC)).param("id", id).update();
    }

    @Override
    public void recordSignIn(UUID id, String provider, String device) {
        jdbc.sql("insert into sign_in (user_id, provider, device) values (:id, :provider, :device)")
                .param("id", id).param("provider", provider).param("device", device).update();
        jdbc.sql("delete from sign_in where user_id = :id and id not in (select id from sign_in where user_id = :id order by id desc limit 10)")
                .param("id", id).update();
    }

    @Override
    public List<SignIn> findRecentSignIns(UUID id) {
        return jdbc.sql("select at, provider, device from sign_in where user_id = :id order by id desc").param("id", id)
                .query((rs, row) -> new SignIn(instant(rs, "at"), rs.getString("provider"), rs.getString("device"))).list();
    }

    @Override
    public void delete(UUID id) {
        jdbc.sql("delete from app_user where id = :id").param("id", id).update();
    }

    private static User toUser(ResultSet rs, int row) throws SQLException {
        var digest = new DigestSubscription(rs.getBoolean("digest_active"), Optional.ofNullable(instant(rs, "digest_sent_at")), rs.getObject("unsubscribe_token", UUID.class));
        return new User(rs.getObject("id", UUID.class), rs.getString("email"), instant(rs, "sessions_valid_since"), digest);
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        OffsetDateTime value = rs.getObject(column, OffsetDateTime.class);
        return value == null ? null : value.toInstant();
    }
}
