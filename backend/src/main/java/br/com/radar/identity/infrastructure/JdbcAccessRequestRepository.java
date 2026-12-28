package br.com.radar.identity.infrastructure;

import br.com.radar.identity.domain.AccessRequest;
import br.com.radar.identity.domain.AccessRequestRepository;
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
import tools.jackson.databind.json.JsonMapper;

@Repository
class JdbcAccessRequestRepository implements AccessRequestRepository {

    private record Content(String name, String email, String reason) {}

    private record Row(UUID id, byte[] content, OffsetDateTime createdAt) {}

    private static final String CONTEXT = "access-request";

    private final JdbcClient jdbc;
    private final JsonMapper json;
    private final Encryptor encryptor;
    private final SecretKeySpec emailKey;

    JdbcAccessRequestRepository(JdbcClient jdbc, JsonMapper json, Encryptor encryptor, AppProperties properties) {
        this.jdbc = jdbc;
        this.json = json;
        this.encryptor = encryptor;
        this.emailKey = deriveEmailKey(properties.dataKey());
    }

    @Override
    public boolean hasPending(String email) {
        return jdbc.sql("select exists(select 1 from access_request where email_key = :key and status = 'pending')")
                .param("key", keyOf(email)).query(Boolean.class).single();
    }

    @Override
    public boolean wasRejectedSince(String email, Instant since) {
        return jdbc.sql("""
                        select exists(select 1 from access_request
                          where email_key = :key and status = 'rejected' and decided_at >= :since)
                        """)
                .param("key", keyOf(email)).param("since", since.atOffset(ZoneOffset.UTC))
                .query(Boolean.class).single();
    }

    @Override
    public int countPending() {
        return jdbc.sql("select count(*) from access_request where status = 'pending'")
                .query(Integer.class).single();
    }

    @Override
    public boolean add(String name, String email, String reason) {
        forgetOld();
        String plain = json.writeValueAsString(new Content(name, email, reason));
        return jdbc.sql("""
                        insert into access_request (id, email_key, content) values (:id, :key, :content)
                        on conflict (email_key) where status = 'pending' do nothing
                        """)
                .param("id", UUID.randomUUID()).param("key", keyOf(email))
                .param("content", encryptor.encrypt(plain.getBytes(StandardCharsets.UTF_8), CONTEXT))
                .update() > 0;
    }

    @Override
    public List<AccessRequest> findPending(int limit) {
        forgetOld();
        return jdbc.sql("""
                        select id, content, created_at from access_request
                        where status = 'pending' order by created_at, id limit :limit
                        """)
                .param("limit", limit).query(Row.class).list().stream().map(this::toRequest).toList();
    }

    @Override
    public Optional<AccessRequest> findPendingById(UUID id) {
        return jdbc.sql("select id, content, created_at from access_request where id = :id and status = 'pending'")
                .param("id", id).query(Row.class).optional().map(this::toRequest);
    }

    @Override
    public boolean decide(UUID id, boolean approved) {
        return jdbc.sql("""
                        update access_request set status = :status, decided_at = now()
                        where id = :id and status = 'pending'
                        """)
                .param("status", approved ? "approved" : "rejected").param("id", id).update() > 0;
    }

    /** Pedido não é cadastro: decidido ou pendente velho some depois de 90 dias. */
    private void forgetOld() {
        jdbc.sql("delete from access_request where coalesce(decided_at, created_at) < now() - interval '90 days'")
                .update();
    }

    private AccessRequest toRequest(Row row) {
        String plain = new String(encryptor.decrypt(row.content(), CONTEXT), StandardCharsets.UTF_8);
        Content content = json.readValue(plain, Content.class);
        return new AccessRequest(row.id(), content.name(), content.email(), content.reason(),
                row.createdAt().toInstant());
    }

    private String keyOf(String email) {
        return HexFormat.of().formatHex(hmac(emailKey, email));
    }

    /** Subchave só para isto, derivada da DATA_KEY: quem lê o banco não reverte o e-mail por força bruta. */
    private static SecretKeySpec deriveEmailKey(String dataKey) {
        byte[] decoded;
        try {
            decoded = Base64.getDecoder().decode(dataKey == null ? "" : dataKey.strip());
        } catch (IllegalArgumentException e) {
            decoded = new byte[0];
        }
        boolean zeroed = true;
        for (byte value : decoded) {
            zeroed &= value == 0;
        }
        if (decoded.length != 32 || zeroed) {
            // Sem reserva conhecida: quem lesse o Redis/banco reverteria o resumo por força bruta.
            throw new IllegalStateException(
                    "DATA_KEY precisa ter 32 bytes em base64. Gere com: openssl rand -base64 32");
        }
        return new SecretKeySpec(
                hmac(new SecretKeySpec(decoded, "HmacSHA256"), "radar:access-request-email:v1"), "HmacSHA256");
    }

    private static byte[] hmac(SecretKeySpec key, String text) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            return mac.doFinal(text.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
