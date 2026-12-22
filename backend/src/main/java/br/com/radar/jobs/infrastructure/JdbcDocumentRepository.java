package br.com.radar.jobs.infrastructure;

import br.com.radar.jobs.domain.DocumentPath;
import br.com.radar.jobs.domain.DocumentRepository;
import br.com.radar.shared.security.Encryptor;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.json.JsonMapper;

@Repository
class JdbcDocumentRepository implements DocumentRepository {

    private record Row(String path, String content) {}

    /** A Vercel limita cada resposta a 4,5 MB. */
    private static final int MAX_PAGE_CHARS = 2_000_000;
    private static final int BATCH = 40;

    private final JdbcClient jdbc;
    private final JsonMapper json;
    private final Encryptor encryptor;

    JdbcDocumentRepository(JdbcClient jdbc, JsonMapper json, Encryptor encryptor) {
        this.jdbc = jdbc;
        this.json = json;
        this.encryptor = encryptor;
    }

    @Override
    public Page findAfter(UUID userId, String path) {
        var content = new StringBuilder("{");
        String last = path;
        boolean hasMore = true;
        while (hasMore && content.length() < MAX_PAGE_CHARS) {
            List<Row> rows = findBatch(userId, last);
            for (Row row : rows) {
                append(content, row.path(), decode(userId, new DocumentPath(row.path()), row.content()));
                last = row.path();
            }
            hasMore = rows.size() == BATCH;
        }
        return new Page(content.append('}').toString(), hasMore ? Optional.of(last) : Optional.empty());
    }

    /** O caminho só tem letras, números, - e /: não precisa de escape. */
    private static void append(StringBuilder json, String path, String content) {
        json.append(json.length() > 1 ? "," : "").append('"').append(path).append("\":").append(content);
    }

    private List<Row> findBatch(UUID userId, String after) {
        return jdbc.sql("select path, content::text as content from document where user_id = :user and path > :after order by path limit " + BATCH)
                .param("user", userId).param("after", after)
                .query(Row.class).list();
    }

    @Override
    public Optional<String> find(UUID userId, DocumentPath path) {
        return jdbc.sql("select content::text from document where user_id = :user and path = :path")
                .param("user", userId).param("path", path.value())
                .query(String.class).optional().map(content -> decode(userId, path, content));
    }

    @Override
    public void save(UUID userId, DocumentPath path, String content) {
        jdbc.sql("""
                insert into document (user_id, path, content) values (:user, :path, cast(:content as jsonb))
                on conflict (user_id, path) do update set content = excluded.content, updated_at = now()""")
                .param("user", userId).param("path", path.value()).param("content", encode(userId, path, content)).update();
    }

    @Override
    public void delete(UUID userId, DocumentPath path) {
        jdbc.sql("delete from document where user_id = :user and path = :path").param("user", userId).param("path", path.value()).update();
    }

    @Override
    public int count(UUID userId) {
        return jdbc.sql("select count(*) from document where user_id = :user").param("user", userId).query(Integer.class).single();
    }

    private String encode(UUID userId, DocumentPath path, String content) {
        if (!path.isPersonal()) {
            return content;
        }
        byte[] encrypted = encryptor.encrypt(content.getBytes(StandardCharsets.UTF_8), context(userId, path));
        return "{\"c\":\"" + Base64.getEncoder().encodeToString(encrypted) + "\"}";
    }

    private String decode(UUID userId, DocumentPath path, String content) {
        if (!path.isPersonal()) {
            return content;
        }
        byte[] encrypted = Base64.getDecoder().decode(json.readTree(content).path("c").asString(""));
        return new String(encryptor.decrypt(encrypted, context(userId, path)), StandardCharsets.UTF_8);
    }

    private static String context(UUID userId, DocumentPath path) {
        return userId + "/" + path.value();
    }
}
