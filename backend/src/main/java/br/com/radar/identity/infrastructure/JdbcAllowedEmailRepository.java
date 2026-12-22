package br.com.radar.identity.infrastructure;

import br.com.radar.identity.domain.AllowedEmail;
import br.com.radar.identity.domain.AllowedEmailRepository;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcAllowedEmailRepository implements AllowedEmailRepository {

    private final JdbcClient jdbc;

    JdbcAllowedEmailRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean contains(String email) {
        return jdbc.sql("select exists(select 1 from allowed_email where email = :email)")
                .param("email", email).query(Boolean.class).single();
    }

    @Override
    public List<AllowedEmail> findAll() {
        return jdbc.sql("select email, added_by, created_at from allowed_email order by created_at, email")
                .query(JdbcAllowedEmailRepository::toAllowedEmail).list();
    }

    @Override
    public boolean add(String email, String addedBy) {
        return jdbc.sql("insert into allowed_email (email, added_by) values (:email, :addedBy) on conflict (email) do nothing")
                .param("email", email).param("addedBy", addedBy).update() > 0;
    }

    @Override
    public boolean remove(String email) {
        return jdbc.sql("delete from allowed_email where email = :email").param("email", email).update() > 0;
    }

    private static AllowedEmail toAllowedEmail(ResultSet rs, int row) throws SQLException {
        OffsetDateTime createdAt = rs.getObject("created_at", OffsetDateTime.class);
        Instant at = createdAt == null ? null : createdAt.toInstant();
        return new AllowedEmail(rs.getString("email"), rs.getString("added_by"), at);
    }
}
