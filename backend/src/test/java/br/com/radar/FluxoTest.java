package br.com.radar;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** O servidor inteiro, com PostgreSQL e Redis de verdade, visto de fora como um navegador vê. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class FluxoTest {
    static final Vizinhos V;

    static {
        try {
            V = new Vizinhos();
        } catch (Exception e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    @DynamicPropertySource
    static void config(DynamicPropertyRegistry r) {
        r.add("radar.app-url", () -> "http://localhost:5173");
        r.add("radar.emails-permitidos", () -> "Ana@Exemplo.com, bia@exemplo.com");
        r.add("radar.dados-chave", () -> "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=");
        r.add("radar.cron-segredo", () -> "segredo-do-cron-123");
        r.add("radar.gupy-url", () -> V.url + "/gupy");
        r.add("radar.email.url", () -> V.url + "/email");
        r.add("radar.email.chave", () -> "re_teste");
        r.add("radar.ia.url", () -> V.url + "/ia/v1");
        r.add("radar.ia.modelo", () -> "muse-spark-1.3");
        r.add("radar.ia.chave", () -> "chave-da-ia");
        r.add("radar.ia.limite-dia", () -> 3);
        for (String p : new String[] {"google", "linkedin"}) {
            r.add("radar.provedores." + p + ".id", () -> p + "-id");
            r.add("radar.provedores." + p + ".segredo", () -> "s");
            r.add("radar.provedores." + p + ".autorizar", () -> V.url + "/autorizar");
            r.add("radar.provedores." + p + ".token", () -> V.url + "/token");
            r.add("radar.provedores." + p + ".jwks", () -> V.url + "/jwks");
            r.add("radar.provedores." + p + ".perfil", () -> V.url + "/perfil");
        }
        r.add("radar.provedores.google.emissor", () -> "https://emissor.teste");
    }

    @Value("${local.server.port}")
    int porta;
    @Autowired
    JdbcClient sql;
    @Autowired
    StringRedisTemplate redis;

    @BeforeEach
    void limpar() {
        sql.sql("delete from usuario").update();
        redis.execute((org.springframework.data.redis.core.RedisCallback<Void>) c -> { c.serverCommands().flushDb(); return null; });
        V.emails.clear();
        V.pedidosIa.clear();
        V.email = "ana@exemplo.com";
        V.verificado = "true";
        V.vagas = "[]";
        V.statusEmail = 200;
        V.buscas = 0;
    }

    Navegador entrou(String email) throws Exception {
        V.email = email;
        var n = new Navegador(porta);
        assertThat(n.entrar(V, "google")).isEqualTo("http://localhost:5173/#conta-ok");
        return n;
    }

    static String gravar(String caminho, String dados) {
        return "{\"ops\":[{\"op\":\"gravar\",\"caminho\":\"" + caminho + "\",\"dados\":" + dados + "}]}";
    }

    static final String PERFIL = "{\"cv\":\"Java, Spring, AWS e Kafka\",\"alvo\":\"Dev Java\",\"tecs\":\"Java, Spring\",\"minimo\":3}";

    @Test
    void semLoginNadaAbre() throws Exception {
        var n = new Navegador(porta);
        assertThat(n.get("/api/dados").statusCode()).isEqualTo(401);
        assertThat(n.get("/api/acessos").statusCode()).isEqualTo(401);
        var eu = n.get("/api/eu");
        assertThat(eu.body()).contains("\"servidor\":true", "\"google\":true").doesNotContain("usuario", "modelo");
        assertThat(n.cookies).doesNotContainKey("radar");
        for (String p : new String[] {"/api/dados", "/api/ia", "/api/buscar", "/api/email", "/api/sair-de-tudo", "/api/avisos"}) assertThat(n.post(p, "{}").statusCode()).as(p).isEqualTo(401);
        assertThat(eu.headers().firstValue("x-content-type-options")).hasValue("nosniff");
        assertThat(eu.headers().firstValue("content-security-policy").orElse("")).contains("default-src 'none'");
        assertThat(eu.headers().firstValue("cache-control").orElse("")).contains("no-store");
    }

    @Test
    void loginComGoogleUsaStatePkceENonce() throws Exception {
        var n = new Navegador(porta);
        String ida = Navegador.para(n.get("/api/entrar/google"));
        assertThat(ida).startsWith(V.url + "/autorizar").contains("code_challenge_method=S256", "nonce=", "state=", "prompt=select_account").doesNotContain("prompt=none");
        assertThat(Navegador.parametro(ida, "redirect_uri")).isEqualTo("http://localhost:5173/api/volta/google");
        String antes = n.cookies.get("radar");
        assertThat(n.entrar(V, "google")).endsWith("#conta-ok");
        assertThat(n.cookies.get("radar")).isNotNull().isNotEqualTo(antes);
        assertThat(n.get("/api/eu").body()).contains("ana@exemplo.com").doesNotContain("chave-da-ia");
        assertThat(n.get("/api/acessos").body()).contains("Chrome, Windows", "google");
    }

    @Test
    void linkedinSemNonceChegaNaMesmaConta() throws Exception {
        entrou("ana@exemplo.com");
        var n = new Navegador(porta);
        assertThat(Navegador.para(n.get("/api/entrar/linkedin"))).doesNotContain("nonce=");
        assertThat(n.entrar(V, "linkedin")).endsWith("#conta-ok");
        assertThat(sql.sql("select count(*) from usuario").query(Integer.class).single()).isEqualTo(1);
    }

    @Test
    void loginRecusado() throws Exception {
        V.email = "estranho@exemplo.com";
        assertThat(new Navegador(porta).entrar(V, "google")).endsWith("#conta-sem-permissao");
        V.email = "ana@exemplo.com";
        V.verificado = "false";
        assertThat(new Navegador(porta).entrar(V, "google")).endsWith("#conta-sem-email");
        V.verificado = "true";
        var n = new Navegador(porta);
        n.get("/api/entrar/google");
        assertThat(Navegador.para(n.get("/api/volta/google?code=c&state=forjado"))).endsWith("#conta-expirou");
        assertThat(Navegador.para(new Navegador(porta).get("/api/volta/google?code=c&state=x"))).endsWith("#conta-expirou");
        n.get("/api/entrar/google");
        V.nonce = "outro";
        String ida = Navegador.para(n.get("/api/entrar/google"));
        assertThat(Navegador.para(n.get("/api/volta/google?code=c&state=" + java.net.URLEncoder.encode(Navegador.parametro(ida, "state"), "UTF-8")))).endsWith("#conta-falhou");
        assertThat(sql.sql("select count(*) from usuario").query(Integer.class).single()).isZero();
    }

    @Test
    void csrfObrigatorioParaGravar() throws Exception {
        var n = entrou("ana@exemplo.com");
        String corpo = gravar("config/perfil", PERFIL);
        assertThat(n.enviar("POST", "/api/dados", corpo, "content-type", "application/json").statusCode()).isEqualTo(403);
        assertThat(n.enviar("POST", "/api/dados", corpo, "content-type", "application/json", "x-xsrf-token", "errado").statusCode()).isEqualTo(403);
        assertThat(n.post("/api/dados", corpo).statusCode()).isEqualTo(200);
    }

    @Test
    void cadaContaSoVeOQueESeuENadaSensivelFicaAberto() throws Exception {
        var ana = entrou("ana@exemplo.com");
        assertThat(ana.post("/api/dados", gravar("config/perfil", PERFIL)).body()).contains("\"recusados\":0");
        assertThat(ana.post("/api/dados", gravar("curriculos/abc", "{\"vagaId\":\"x\",\"markdown\":\"# Ana Segredo\"}")).body()).contains("\"recusados\":0");
        var bia = entrou("bia@exemplo.com");
        assertThat(bia.get("/api/dados").body()).isEqualTo("{\"docs\":{},\"proximo\":null}");
        assertThat(ana.get("/api/dados").body()).contains("Kafka", "Ana Segredo");
        var noBanco = String.join("", sql.sql("select dados::text from documento").query(String.class).list());
        assertThat(noBanco).doesNotContain("Kafka", "Ana Segredo");
        // Copiar o texto cifrado para outra conta não funciona.
        sql.sql("insert into documento (usuario_id, caminho, dados) select b.id, d.caminho, d.dados from documento d, usuario b where b.email = 'bia@exemplo.com' and d.caminho = 'curriculos/abc'").update();
        assertThat(bia.get("/api/dados").statusCode()).isEqualTo(500);
    }

    @Test
    void sessaoFicaNoRedisCifradaEAcabaQuandoDeve() throws Exception {
        var n = entrou("ana@exemplo.com");
        var chaves = redis.keys("radar:sessao:sessions:*");
        assertThat(chaves).isNotEmpty();
        byte[] bruto = redis.execute((org.springframework.data.redis.core.RedisCallback<byte[]>) c -> c.hashCommands().hGetAll(chaves.iterator().next().getBytes()).values().stream().reduce(new byte[0], (a, b) -> { byte[] r = java.util.Arrays.copyOf(a, a.length + b.length); System.arraycopy(b, 0, r, a.length, b.length); return r; }));
        assertThat(new String(bruto, java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain("ana@exemplo.com");
        var outro = entrou("ana@exemplo.com");
        assertThat(n.post("/api/sair", "{}").statusCode()).isEqualTo(200);
        assertThat(n.get("/api/dados").statusCode()).isEqualTo(401);
        assertThat(outro.get("/api/dados").statusCode()).isEqualTo(200);
        var terceiro = entrou("ana@exemplo.com");
        assertThat(outro.post("/api/sair-de-tudo", "{}").statusCode()).isEqualTo(200);
        assertThat(terceiro.get("/api/dados").statusCode()).isEqualTo(401);
        assertThat(entrou("ana@exemplo.com").get("/api/dados").statusCode()).isEqualTo(200);
    }

    @Test
    void entradaEstranhaERecusada() throws Exception {
        var n = entrou("ana@exemplo.com");
        assertThat(n.post("/api/dados", "{\"ops\":[{\"op\":\"gravar\",\"caminho\":\"../x\",\"dados\":{}},{\"op\":\"gravar\",\"caminho\":\"vagas/a\",\"dados\":{\"url\":\"javascript:alert(1)\"}},{\"op\":\"gravar\",\"caminho\":\"vagas/b\",\"dados\":[1]},{\"op\":\"x\",\"caminho\":\"vagas/c\"},null]}").body()).contains("\"recusados\":5");
        assertThat(n.post("/api/dados", "nada").statusCode()).isEqualTo(400);
        assertThat(n.get("/api/dados?apos='%20or%201=1--").statusCode()).isEqualTo(200);
        assertThat(n.enviar("POST", "/api/dados", "x".repeat(4_600_000), "content-type", "application/json").statusCode()).isEqualTo(413);
        for (int i = 0; i < 40; i++) n.get("/api/cron");
        assertThat(n.get("/api/cron").statusCode()).isEqualTo(429);
    }

    @Test
    void muitosItensChegamEmPartes() throws Exception {
        var n = entrou("ana@exemplo.com");
        for (int l = 0; l < 3; l++) {
            var ops = new StringBuilder("{\"ops\":[");
            for (int i = 0; i < 60; i++) ops.append(i > 0 ? "," : "").append("{\"op\":\"gravar\",\"caminho\":\"vagas/v").append(l).append("-").append(i).append("\",\"dados\":{\"url\":\"https://a.com/").append(l).append(i).append("\",\"descricao\":\"").append("d".repeat(15_000)).append("\"}}");
            assertThat(n.post("/api/dados", ops.append("]}").toString()).statusCode()).isEqualTo(200);
        }
        String p1 = n.get("/api/dados").body(), prox = p1.replaceAll("(?s).*\"proximo\":\"([^\"]+)\"}$", "$1");
        assertThat(p1.length()).isLessThan(4_000_000);
        assertThat(prox).startsWith("vagas/");
        String p2 = n.get("/api/dados?apos=" + prox).body();
        assertThat(p2).endsWith("\"proximo\":null}");
        assertThat(p1.split("\"url\"").length + p2.split("\"url\"").length - 2).isEqualTo(180);
    }

    @Test
    void rodadaDiariaEnviaSoOQueCombinaEUmaVez() throws Exception {
        var n = entrou("ana@exemplo.com");
        n.post("/api/dados", gravar("config/perfil", PERFIL));
        V.vagas = "[" + Vizinhos.vaga(1, "Dev <b>Java</b>", "Java, Spring, AWS e Kafka") + "," + Vizinhos.vaga(2, "Dev Python", "Python, AWS, Kafka") + "," + Vizinhos.vaga(3, "Dev Java Jr", "Java") + "]";
        assertThat(n.get("/api/cron").statusCode()).isEqualTo(401);
        var auth = new String[] {"authorization", "Bearer segredo-do-cron-123"};
        assertThat(n.get("/api/cron", auth).body()).contains("\"contas\":0");
        assertThat(n.post("/api/avisos", "{\"sim\":true}").body()).contains("true");
        V.statusEmail = 500;
        assertThat(n.get("/api/cron", auth).statusCode()).isEqualTo(500);
        V.statusEmail = 200;
        assertThat(n.get("/api/cron", auth).body()).contains("\"enviadas\":1");
        assertThat(n.get("/api/cron", auth).body()).contains("\"enviadas\":0");
        assertThat(V.emails).hasSize(2);
        assertThat(V.emails.get(1)).contains("ana@exemplo.com", "&lt;b&gt;Java", "job/1", "List-Unsubscribe").doesNotContain("job/2", "job/3", "00603d\\\">Dev <b>Java");
        assertThat(n.get("/api/dados").body()).contains("job/1", "job/3", "avisos/m-").doesNotContain("job/2");
        // Mesma busca em menos de 30 minutos vem do cache.
        assertThat(V.buscas).isEqualTo(1);
        String t = V.emails.get(1).replaceAll("(?s).*cancelar\\?t=([0-9a-f-]{36}).*", "$1");
        var fora = new Navegador(porta);
        assertThat(fora.get("/api/cancelar?t=" + t).body()).contains("<form");
        assertThat(fora.get("/api/cancelar?t=" + UUID.randomUUID()).body()).doesNotContain("<form");
        assertThat(fora.enviar("POST", "/api/cancelar?t=" + t, "List-Unsubscribe=One-Click", "content-type", "application/x-www-form-urlencoded").statusCode()).isEqualTo(200);
        assertThat(n.get("/api/eu").body()).contains("\"querEmail\":false");
    }

    @Test
    void iaRepassaSemMostrarAChaveERespeitaOLimite() throws Exception {
        var n = entrou("ana@exemplo.com");
        assertThat(n.post("/api/ia", "{\"texto\":\"oi\"}").body()).contains("funcionando", "\"cortado\":false");
        assertThat(V.pedidosIa.getFirst()).startsWith("Bearer chave-da-ia").contains("muse-spark-1.3");
        assertThat(n.post("/api/ia", "{\"texto\":\"\"}").statusCode()).isEqualTo(400);
        n.post("/api/ia", "{\"texto\":\"oi\"}");
        n.post("/api/ia", "{\"texto\":\"oi\"}");
        assertThat(n.post("/api/ia", "{\"texto\":\"oi\"}").statusCode()).isEqualTo(429);
    }

    @Test
    void emailDeTesteEApagarConta() throws Exception {
        var n = entrou("ana@exemplo.com");
        V.statusEmail = 403;
        assertThat(n.post("/api/email", "{}").body()).contains("email_remetente");
        n.post("/api/dados", gravar("config/perfil", PERFIL));
        assertThat(n.enviar("DELETE", "/api/dados", null, "x-xsrf-token", n.cookies.get("XSRF-TOKEN")).statusCode()).isEqualTo(200);
        assertThat(sql.sql("select (select count(*) from usuario) + (select count(*) from documento) + (select count(*) from acesso)").query(Integer.class).single()).isZero();
        assertThat(n.get("/api/dados").statusCode()).isEqualTo(401);
    }
}
