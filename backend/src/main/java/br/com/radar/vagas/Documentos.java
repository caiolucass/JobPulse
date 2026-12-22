package br.com.radar.vagas;

import br.com.radar.web.Cofre;
import br.com.radar.web.Erro;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Repository
public class Documentos {
    public record Op(String op, String caminho, JsonNode dados) {}

    private record Linha(String caminho, String dados) {}

    private static final Pattern CAMINHO = Pattern.compile("config/perfil|(vagas|curriculos|candidaturas|avisos)/[a-z0-9-]{1,120}");
    private static final int MAX_ITENS = 6000, MAX_ITEM = 300_000, MAX_PARTE = 2_000_000, LOTE = 40;

    private final JdbcClient sql;
    private final JsonMapper json;
    private final Cofre cofre;

    Documentos(JdbcClient sql, JsonMapper json, Cofre cofre) {
        this.sql = sql;
        this.json = json;
        this.cofre = cofre;
    }

    /** Vagas e avisos são anúncios públicos; o resto é sobre a pessoa. */
    private static boolean sensivel(String caminho) {
        return !caminho.startsWith("vagas/") && !caminho.startsWith("avisos/");
    }

    private String fechar(UUID usuario, String caminho, String dados) {
        if (!sensivel(caminho)) return dados;
        return "{\"c\":\"" + Base64.getEncoder().encodeToString(cofre.fechar(dados.getBytes(StandardCharsets.UTF_8), usuario + "/" + caminho)) + "\"}";
    }

    private String abrir(UUID usuario, String caminho, String dados) {
        if (!sensivel(caminho)) return dados;
        return new String(cofre.abrir(Base64.getDecoder().decode(json.readTree(dados).path("c").asString("")), usuario + "/" + caminho), StandardCharsets.UTF_8);
    }

    /** Em partes: a Vercel limita cada resposta a 4,5 MB. */
    public String parte(UUID usuario, String apos) {
        var s = new StringBuilder("{\"docs\":{");
        String ultimo = apos;
        boolean mais = true;
        int n = 0;
        while (mais && s.length() < MAX_PARTE) {
            List<Linha> l = sql.sql("select caminho, dados::text as dados from documento where usuario_id = :u and caminho > :a order by caminho limit " + LOTE).param("u", usuario).param("a", ultimo).query(Linha.class).list();
            for (Linha x : l) {
                // O caminho só tem letras, números, - e /: não precisa de escape.
                s.append(n++ > 0 ? "," : "").append('"').append(x.caminho()).append("\":").append(abrir(usuario, x.caminho(), x.dados()));
                ultimo = x.caminho();
            }
            mais = l.size() == LOTE;
        }
        return s.append("},\"proximo\":").append(mais ? '"' + ultimo + '"' : "null").append('}').toString();
    }

    /** Devolve quantos foram recusados por não terem a forma esperada. */
    @Transactional
    public int aplicar(UUID usuario, List<Op> ops) {
        int recusados = 0;
        boolean gravou = false;
        for (Op o : ops) {
            if (o == null || o.caminho() == null || !CAMINHO.matcher(o.caminho()).matches()) {
                recusados++;
            } else if ("apagar".equals(o.op())) {
                sql.sql("delete from documento where usuario_id = :u and caminho = :c").param("u", usuario).param("c", o.caminho()).update();
            } else if ("gravar".equals(o.op()) && aceita(o)) {
                gravar(usuario, o.caminho(), o.dados());
                gravou = true;
            } else {
                recusados++;
            }
        }
        if (gravou && sql.sql("select count(*) from documento where usuario_id = :u").param("u", usuario).query(Integer.class).single() > MAX_ITENS) throw new Erro(HttpStatus.INSUFFICIENT_STORAGE, "cheio");
        return recusados;
    }

    private boolean aceita(Op o) {
        if (o.dados() == null || !o.dados().isObject()) return false;
        if (o.caminho().startsWith("vagas/") && !Vaga.linkSeguro(o.dados().path("url").asString(""))) return false;
        String t = json.writeValueAsString(o.dados());
        // O PostgreSQL não guarda o caractere nulo em jsonb.
        return t.length() <= MAX_ITEM && !t.contains("\\u0000");
    }

    void gravar(UUID usuario, String caminho, Object dados) {
        sql.sql("insert into documento (usuario_id, caminho, dados) values (:u, :c, cast(:d as jsonb)) on conflict (usuario_id, caminho) do update set dados = excluded.dados, atualizado = now()")
            .param("u", usuario).param("c", caminho).param("d", fechar(usuario, caminho, json.writeValueAsString(dados))).update();
    }

    Perfil perfil(UUID usuario) {
        return sql.sql("select dados::text from documento where usuario_id = :u and caminho = 'config/perfil'").param("u", usuario).query(String.class).optional().map(t -> Perfil.de(json.readTree(abrir(usuario, "config/perfil", t)))).orElse(Perfil.VAZIO);
    }

    Set<String> idsDeVagas(UUID usuario) {
        return new HashSet<>(sql.sql("select substr(caminho, 7) from documento where usuario_id = :u and caminho like 'vagas/%'").param("u", usuario).query(String.class).list());
    }

    /** Vagas que a busca automática avisou, ainda não lidas nem arquivadas, desde o último envio. */
    List<Vaga> avisadas(UUID usuario, Instant desde) {
        return sql.sql("""
            select v.dados::text from documento a
            join documento v on v.usuario_id = a.usuario_id and v.caminho = 'vagas/' || (a.dados ->> 'vagaId')
            where a.usuario_id = :u and a.caminho like 'avisos/m-%' and a.dados ->> 'lido' = 'false' and a.dados ->> 'criado' > :d
              and coalesce(v.dados ->> 'status', '') <> 'arquivada'
            order by a.caminho limit 200""").param("u", usuario).param("d", desde.toString()).query(String.class).list().stream().map(t -> Vaga.de(json.readTree(t))).filter(v -> Vaga.linkSeguro(v.url())).toList();
    }
}
