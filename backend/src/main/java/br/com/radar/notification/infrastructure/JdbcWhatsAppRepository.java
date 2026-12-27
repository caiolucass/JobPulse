package br.com.radar.notification.infrastructure;

import br.com.radar.notification.domain.WhatsAppRepository;
import br.com.radar.notification.domain.WhatsAppSubscription;
import br.com.radar.shared.config.AppProperties;
import br.com.radar.shared.security.Encryptor;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
class JdbcWhatsAppRepository implements WhatsAppRepository {

    private final JdbcClient jdbc;
    private final Encryptor encryptor;
    private final AppProperties app;

    JdbcWhatsAppRepository(JdbcClient jdbc, Encryptor encryptor, AppProperties app) {
        this.jdbc = jdbc;
        this.encryptor = encryptor;
        this.app = app;
    }

    @Override
    public Optional<WhatsAppSubscription> findByUser(UUID userId) {
        return jdbc.sql("""
                select phone, status, consent_at, consent_version, verified_at, code_hash, code_expires_at, code_attempts, last_sent_at
                from whatsapp_subscription where user_id = :user
                """).param("user", userId)
                .query((row, number) -> new WhatsAppSubscription(
                        userId,
                        decrypt(userId, row.getBytes(1)),
                        row.getString(2),
                        instant(row.getObject(3, OffsetDateTime.class)),
                        row.getString(4),
                        instant(row.getObject(5, OffsetDateTime.class)),
                        row.getString(6),
                        instant(row.getObject(7, OffsetDateTime.class)),
                        row.getInt(8),
                        instant(row.getObject(9, OffsetDateTime.class))))
                .optional();
    }

    @Override
    public List<UUID> findActiveUserIds() {
        return jdbc.sql("select user_id from whatsapp_subscription where status = 'active' and verified_at is not null")
                .query(UUID.class).list();
    }

    @Override
    public Optional<Instant> findLastSentAt(UUID userId) {
        return jdbc.sql("select last_sent_at from whatsapp_subscription where user_id = :user and last_sent_at is not null")
                .param("user", userId)
                .query((row, number) -> row.getObject(1, OffsetDateTime.class).toInstant()).optional();
    }

    @Override
    public void savePending(UUID userId, String phone, String codeHash, Instant codeExpiresAt, Instant consentAt, String consentVersion) {
        jdbc.sql("""
                insert into whatsapp_subscription
                  (user_id, phone, phone_hash, status, consent_at, consent_version, verified_at,
                   code_hash, code_expires_at, code_attempts, last_sent_at, updated_at)
                values (:user, :phone, :hash, 'pending', :consent, :version, null, :code, :expires, 0, null, now())
                on conflict (user_id) do update set
                  phone = excluded.phone, phone_hash = excluded.phone_hash, status = 'pending',
                  consent_at = excluded.consent_at, consent_version = excluded.consent_version,
                  verified_at = null, code_hash = excluded.code_hash,
                  code_expires_at = excluded.code_expires_at, code_attempts = 0,
                  last_sent_at = null, updated_at = now()
                """)
                .param("user", userId).param("phone", encrypt(userId, phone)).param("hash", phoneHash(phone))
                .param("consent", at(consentAt)).param("version", consentVersion)
                .param("code", codeHash).param("expires", at(codeExpiresAt)).update();
    }

    @Override
    public void registerFailedAttempt(UUID userId) {
        jdbc.sql("update whatsapp_subscription set code_attempts = code_attempts + 1, updated_at = now() where user_id = :user")
                .param("user", userId).update();
    }

    @Override
    @Transactional
    public boolean activate(UUID userId, String codeHash, Instant verifiedAt) {
        // Atômico e amarrado ao código conferido: se o pendente mudou no meio
        // (troca de número em paralelo), nada liga.
        int updated = jdbc.sql("""
                update whatsapp_subscription
                set status = 'active', verified_at = :at, code_hash = null, code_expires_at = null, updated_at = now()
                where user_id = :user and status = 'pending' and code_hash = :code
                  and code_expires_at > :at and code_attempts < 5
                """).param("user", userId).param("code", codeHash).param("at", at(verifiedAt)).update();
        if (updated == 0) {
            return false;
        }
        // O código provou que o número é desta conta: o mesmo número em outra
        // conta é desligado e apagado, para o aviso nunca ir para a pessoa
        // errada. Apagar linha a linha, cifrando o vazio no contexto de cada
        // dono: o AAD é por conta, e vazio cifrado no contexto de outra conta
        // não decifra na leitura dela.
        List<UUID> others = jdbc.sql("""
                select user_id from whatsapp_subscription
                where user_id <> :user and phone_hash =
                  (select phone_hash from whatsapp_subscription where user_id = :user)
                """).param("user", userId).query(UUID.class).list();
        others.forEach(this::erasePhone);
        return true;
    }

    @Override
    public boolean isSuppressed(String phone, Instant since) {
        return jdbc.sql("select count(*) from whatsapp_opt_out where phone_hash = :hash and opted_out_at > :since")
                .param("hash", phoneHash(phone)).param("since", at(since)).query(Integer.class).single() > 0;
    }

    @Override
    @Transactional
    public boolean tryReserveVerification(String phone, Instant since, int max, Instant now) {
        String hash = phoneHash(phone);
        // Trava por número até o fim da transação: conferir e registrar viram
        // um passo só, mesmo com pedidos paralelos de contas diferentes.
        jdbc.sql("select pg_advisory_xact_lock(hashtext(:hash))").param("hash", hash)
                .query((row, number) -> 1).optional();
        int sent = jdbc.sql("select count(*) from whatsapp_verification where phone_hash = :hash and sent_at > :since")
                .param("hash", hash).param("since", at(since)).query(Integer.class).single();
        if (sent >= max) {
            return false;
        }
        jdbc.sql("insert into whatsapp_verification (phone_hash, sent_at) values (:hash, :at)")
                .param("hash", hash).param("at", at(now)).update();
        jdbc.sql("delete from whatsapp_verification where sent_at < :at")
                .param("at", at(now.minus(java.time.Duration.ofDays(2)))).update();
        return true;
    }

    @Override
    public void revoke(UUID userId) {
        // Revogar apaga o número guardado: fica só o registro da permissão.
        jdbc.sql("""
                update whatsapp_subscription
                set status = 'revoked', phone = :empty, phone_hash = '',
                    code_hash = null, code_expires_at = null, updated_at = now()
                where user_id = :user
                """).param("user", userId).param("empty", encrypt(userId, "")).update();
    }

    @Override
    @Transactional
    public void revokeByPhone(String phone) {
        String hash = phoneHash(phone);
        jdbc.sql("""
                insert into whatsapp_opt_out (phone_hash, opted_out_at) values (:hash, now())
                on conflict (phone_hash) do update set opted_out_at = now()
                """).param("hash", hash).update();
        // PARAR apaga o número guardado igual à revogação na tela, linha a
        // linha no contexto de cada dono.
        List<UUID> owners = jdbc.sql(
                "select user_id from whatsapp_subscription where phone_hash = :hash and status <> 'revoked'")
                .param("hash", hash).query(UUID.class).list();
        owners.forEach(this::erasePhone);
    }

    private void erasePhone(UUID owner) {
        jdbc.sql("""
                update whatsapp_subscription
                set status = 'revoked', phone = :empty, phone_hash = '',
                    code_hash = null, code_expires_at = null, updated_at = now()
                where user_id = :user
                """).param("user", owner).param("empty", encrypt(owner, "")).update();
    }

    @Override
    public void markSent(UUID userId, Instant sentAt) {
        jdbc.sql("update whatsapp_subscription set last_sent_at = :at, updated_at = now() where user_id = :user and status = 'active'")
                .param("user", userId).param("at", at(sentAt)).update();
    }

    private byte[] encrypt(UUID userId, String phone) {
        return encryptor.encrypt(phone.getBytes(StandardCharsets.UTF_8), contextOf(userId));
    }

    private String decrypt(UUID userId, byte[] content) {
        return new String(encryptor.decrypt(content, contextOf(userId)), StandardCharsets.UTF_8);
    }

    private static String contextOf(UUID userId) {
        return "whatsapp:" + userId;
    }

    /**
     * Hash com a chave de dados do servidor: achar a conta pelo número que
     * respondeu PARAR sem guardar o número legível nem um hash que dê para
     * testar número por número fora daqui.
     */
    private String phoneHash(String phone) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            byte[] key = Base64.getDecoder().decode(app.dataKey());
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(phone.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            throw new IllegalStateException("chave de dados inválida", e);
        }
    }

    private static OffsetDateTime at(Instant instant) {
        return instant == null ? null : instant.atOffset(ZoneOffset.UTC);
    }

    private static Instant instant(OffsetDateTime value) {
        return value == null ? null : value.toInstant();
    }
}
