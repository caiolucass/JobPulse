package br.com.radar.conta;

import br.com.radar.RadarProps;
import br.com.radar.web.Erro;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class Usuarios {
    public record Conta(UUID id, String email, UUID descadastro, OffsetDateTime emailAte, boolean querEmail) {}

    private static final Duration MAXIMO = Duration.ofDays(30);
    private final JdbcClient sql;
    private final RadarProps props;

    Usuarios(JdbcClient sql, RadarProps props) {
        this.sql = sql;
        this.props = props;
    }

    public record Acesso(OffsetDateTime quando, String provedor, String aparelho) {}

    /** O e-mail confirmado é a conta: entrar com Google ou com LinkedIn leva ao mesmo lugar. */
    UUID entrar(String email, String nome) {
        return sql.sql("insert into usuario (email, nome) values (:e, :n) on conflict (email) do update set nome = excluded.nome returning id").param("e", email).param("n", nome).query(UUID.class).single();
    }

    void registrarAcesso(UUID id, String provedor, String aparelho) {
        sql.sql("insert into acesso (usuario_id, provedor, aparelho) values (:id, :p, :a)").param("id", id).param("p", provedor).param("a", aparelho).update();
        sql.sql("delete from acesso where usuario_id = :id and id not in (select id from acesso where usuario_id = :id order by id desc limit 10)").param("id", id).update();
    }

    List<Acesso> acessos(UUID id) {
        return sql.sql("select quando, provedor, aparelho from acesso where usuario_id = :id order by id desc").param("id", id).query(Acesso.class).list();
    }

    void encerrarSessoes(UUID id) {
        sql.sql("update usuario set sessoes_desde = now() where id = :id").param("id", id).update();
    }

    /** Confere a cada pedido: sair da lista, apagar a conta ou encerrar tudo vale na hora para as sessões abertas. */
    public boolean vale(UsuarioLogado u) {
        return u != null && props.permitido(u.email()) && u.desde().isAfter(Instant.now().minus(MAXIMO)) && sql.sql("select exists (select 1 from usuario where id = :id and sessoes_desde <= :d)").param("id", u.id()).param("d", u.desde().atOffset(ZoneOffset.UTC)).query(Boolean.class).single();
    }

    public UUID exigir(UsuarioLogado u) {
        if (!vale(u)) throw new Erro(HttpStatus.UNAUTHORIZED, "entre");
        return u.id();
    }

    public Conta conta(UUID id) {
        return sql.sql("select id, email, descadastro, email_ate, quer_email from usuario where id = :id").param("id", id).query(Conta.class).single();
    }

    /** Contas que pediram o e-mail diário. */
    public List<UUID> comEmail() {
        return sql.sql("select id from usuario where quer_email").query(UUID.class).list();
    }

    public void quererEmail(UUID id, boolean sim) {
        sql.sql("update usuario set quer_email = :s where id = :id").param("s", sim).param("id", id).update();
    }

    public void enviadoAte(UUID id, Instant ate) {
        sql.sql("update usuario set email_ate = :a where id = :id").param("a", ate.atOffset(ZoneOffset.UTC)).param("id", id).update();
    }

    public boolean descadastroExiste(UUID token) {
        return sql.sql("select exists (select 1 from usuario where descadastro = :t)").param("t", token).query(Boolean.class).single();
    }

    public void descadastrar(UUID token) {
        sql.sql("update usuario set quer_email = false where descadastro = :t").param("t", token).update();
    }

    public void apagar(UUID id) {
        sql.sql("delete from usuario where id = :id").param("id", id).update();
    }
}
