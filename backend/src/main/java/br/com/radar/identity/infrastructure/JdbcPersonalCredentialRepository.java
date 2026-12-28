package br.com.radar.identity.infrastructure;

import br.com.radar.identity.domain.PersonalCredential;
import br.com.radar.identity.domain.PersonalCredentialRepository;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcPersonalCredentialRepository implements PersonalCredentialRepository {

    private final JdbcClient jdbc;

    JdbcPersonalCredentialRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<PersonalCredential> findByEmail(String email) {
        return jdbc.sql("select email, name, password_hash, verified_at from personal_credential where email = :email")
                .param("email", email).query(JdbcPersonalCredentialRepository::toCredential).optional();
    }

    @Override
    public boolean create(String email, String name, String passwordHash) {
        return jdbc.sql("""
                        insert into personal_credential (email, name, password_hash) values (:email, :name, :hash)
                        on conflict (email) do nothing""")
                .param("email", email).param("name", name).param("hash", passwordHash).update() > 0;
    }

    @Override
    public void applyVerified(String email, String name, String passwordHash, Instant at) {
        jdbc.sql("""
                        insert into personal_credential (email, name, password_hash, verified_at)
                        values (:email, :name, :hash, :at)
                        on conflict (email) do update
                          set name = excluded.name, password_hash = excluded.password_hash,
                              verified_at = coalesce(personal_credential.verified_at, excluded.verified_at),
                              updated_at = now()""")
                .param("email", email).param("name", name).param("hash", passwordHash)
                .param("at", OffsetDateTime.ofInstant(at, ZoneOffset.UTC)).update();
    }

    @Override
    public void changePassword(String email, String passwordHash, Instant at) {
        jdbc.sql("""
                        update personal_credential
                        set password_hash = :hash, verified_at = coalesce(verified_at, :at), updated_at = now()
                        where email = :email""")
                .param("email", email).param("hash", passwordHash)
                .param("at", OffsetDateTime.ofInstant(at, ZoneOffset.UTC)).update();
    }

    @Override
    public void delete(String email) {
        jdbc.sql("delete from auth_code where email = :email").param("email", email).update();
        jdbc.sql("delete from personal_credential where email = :email").param("email", email).update();
    }

    @Override
    public boolean saveCode(String email, String purpose, String codeHash, Instant expiresAt, Instant notBefore,
            String pendingName, String pendingPasswordHash) {
        return jdbc.sql("""
                        insert into auth_code (email, purpose, code_hash, expires_at, attempts, created_at,
                                               pending_name, pending_password_hash)
                        values (:email, :purpose, :hash, :expires, 0, now(), :pendingName, :pendingHash)
                        on conflict (email, purpose) do update
                          set code_hash = excluded.code_hash, expires_at = excluded.expires_at,
                              attempts = 0, created_at = now(),
                              pending_name = coalesce(excluded.pending_name, auth_code.pending_name),
                              pending_password_hash = coalesce(excluded.pending_password_hash, auth_code.pending_password_hash)
                          where auth_code.created_at <= :notBefore""")
                .param("email", email).param("purpose", purpose).param("hash", codeHash)
                .param("expires", OffsetDateTime.ofInstant(expiresAt, ZoneOffset.UTC))
                .param("notBefore", OffsetDateTime.ofInstant(notBefore, ZoneOffset.UTC))
                .param("pendingName", pendingName).param("pendingHash", pendingPasswordHash).update() > 0;
    }

    @Override
    public Optional<StoredCode> consumeAttempt(String email, String purpose, int maxAttempts, Instant now) {
        return jdbc.sql("""
                        update auth_code set attempts = attempts + 1
                        where email = :email and purpose = :purpose and attempts < :max and expires_at > :now
                        returning code_hash, expires_at, attempts, pending_name, pending_password_hash""")
                .param("email", email).param("purpose", purpose).param("max", maxAttempts)
                .param("now", OffsetDateTime.ofInstant(now, ZoneOffset.UTC))
                .query((rs, row) -> new StoredCode(rs.getString("code_hash"), instant(rs, "expires_at"),
                        rs.getInt("attempts"), rs.getString("pending_name"), rs.getString("pending_password_hash")))
                .optional();
    }

    @Override
    public boolean claimCode(String email, String purpose, String codeHash) {
        return jdbc.sql("delete from auth_code where email = :email and purpose = :purpose and code_hash = :hash")
                .param("email", email).param("purpose", purpose).param("hash", codeHash).update() > 0;
    }

    @Override
    public void deleteCode(String email, String purpose) {
        jdbc.sql("delete from auth_code where email = :email and purpose = :purpose")
                .param("email", email).param("purpose", purpose).update();
    }

    private static PersonalCredential toCredential(ResultSet rs, int row) throws SQLException {
        return new PersonalCredential(rs.getString("email"), rs.getString("name"),
                rs.getString("password_hash"), instant(rs, "verified_at"));
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        OffsetDateTime value = rs.getObject(column, OffsetDateTime.class);
        return value == null ? null : value.toInstant();
    }
}
