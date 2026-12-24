package br.com.radar;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.support.Browser;
import br.com.radar.support.ExternalServices;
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

/** O servidor inteiro, com PostgreSQL e Redis de verdade, visto de visitor como um navegador vê. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiIntegrationTest {
    static final ExternalServices SERVICES;

    static {
        try {
            SERVICES = new ExternalServices();
        } catch (Exception e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry r) {
        r.add("radar.app.url", () -> "http://localhost:5173");
        r.add("radar.identity.allowed-emails", () -> "Ana@Exemplo.com, bia@exemplo.com");
        r.add("radar.app.allowed-origins", () -> "https://parceiro.exemplo");
        r.add("radar.app.data-key", () -> "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=");
        r.add("radar.cron-secret", () -> "cron-secret-123");
        r.add("radar.jobs.gupy-url", () -> SERVICES.url + "/gupy");
        r.add("radar.jobs.jobicy-mcp-url", () -> SERVICES.url + "/jobicy");
        r.add("radar.jobs.himalayas-url", () -> SERVICES.url + "/himalayas");
        r.add("radar.jobs.greenhouse-url", () -> SERVICES.url + "/ats/");
        r.add("radar.jobs.lever-url", () -> SERVICES.url + "/ats/");
        r.add("radar.jobs.ashby-url", () -> SERVICES.url + "/ats/");
        r.add("radar.email.url", () -> SERVICES.url + "/email");
        r.add("radar.email.api-key", () -> "re_teste");
        r.add("radar.push.allowed-origins", () -> SERVICES.url.replace(".", "\\."));
        r.add("radar.assistant.url", () -> SERVICES.url + "/ai/v1");
        r.add("radar.assistant.model", () -> "muse-spark-1.3");
        r.add("radar.assistant.api-key", () -> "ai-key");
        r.add("radar.assistant.daily-limit", () -> 3);
        for (String p : new String[] {"google", "linkedin"}) {
            r.add("radar.identity.providers." + p + ".client-id", () -> p + "-id");
            r.add("radar.identity.providers." + p + ".client-secret", () -> "s");
            r.add("radar.identity.providers." + p + ".authorization-uri", () -> SERVICES.url + "/autorizar");
            r.add("radar.identity.providers." + p + ".token-uri", () -> SERVICES.url + "/token");
            r.add("radar.identity.providers." + p + ".jwk-set-uri", () -> SERVICES.url + "/jwks");
            r.add("radar.identity.providers." + p + ".user-info-uri", () -> SERVICES.url + "/userinfo");
        }
        r.add("radar.identity.providers.google.issuer", () -> "https://issuer.test");
    }

    @Value("${local.server.port}")
    int port;
    @Autowired
    JdbcClient sql;
    @Autowired
    StringRedisTemplate redis;

    @BeforeEach
    void reset() {
        sql.sql("delete from app_user").update();
        sql.sql("delete from allowed_email").update();
        sql.sql("delete from access_request").update();
        redis.execute((org.springframework.data.redis.core.RedisCallback<Void>) c -> { c.serverCommands().flushDb(); return null; });
        SERVICES.emails.clear();
        SERVICES.prompts.clear();
        SERVICES.email = "ana@exemplo.com";
        SERVICES.emailVerified = "true";
        SERVICES.jobs = "[]";
        SERVICES.remoteJobs = "[]";
        SERVICES.mcpCalls.clear();
        SERVICES.emailStatus = 200;
        SERVICES.pushes.clear();
        SERVICES.pushStatus = 201;
        SERVICES.searches = 0;
    }

    Browser signedIn(String email) throws Exception {
        SERVICES.email = email;
        var n = new Browser(port);
        assertThat(n.signIn(SERVICES, "google")).isEqualTo("http://localhost:5173/#login-ok");
        return n;
    }

    static String save(String caminho, String dados) {
        return "{\"changes\":[{\"action\":\"save\",\"path\":\"" + caminho + "\",\"data\":" + dados + "}]}";
    }

    static final String PROFILE = "{\"cv\":\"Java, Spring, AWS e Kafka\",\"alvo\":\"Dev Java\",\"tecs\":\"Java, Spring\",\"minimo\":3}";

    @Test
    void requiresSignInForEverything() throws Exception {
        var n = new Browser(port);
        assertThat(n.get("/api/documents").statusCode()).isEqualTo(401);
        assertThat(n.get("/api/account/sign-ins").statusCode()).isEqualTo(401);
        assertThat(n.get("/api/notifications").statusCode()).isEqualTo(401);
        var eu = n.get("/api/me");
        assertThat(eu.body()).contains("\"google\":true").doesNotContain("\"user\"", "assistantModel");
        assertThat(n.cookies).doesNotContainKey("radar");
        for (String p : new String[] {"/api/documents", "/api/assistant", "/api/jobs/discover", "/api/jobs/lookup", "/api/jobs/read", "/api/digest/test", "/api/push/subscribe", "/api/push/test", "/api/notifications/read-all", "/api/account/sign-out-everywhere"}) assertThat(n.post(p, "{}").statusCode()).as(p).isEqualTo(401);
        assertThat(eu.headers().firstValue("x-content-type-options")).hasValue("nosniff");
        assertThat(eu.headers().firstValue("content-security-policy").orElse("")).contains("default-src 'none'");
        assertThat(eu.headers().firstValue("cache-control").orElse("")).contains("no-store");
    }

    @Test
    void readsTheAccountFromCacheAndWritesThroughIt() throws Exception {
        var n = signedIn("ana@exemplo.com");
        var keys = redis.keys("radar:cache:user:*");
        assertThat(keys).hasSize(1);
        byte[] raw = redis.execute((org.springframework.data.redis.core.RedisCallback<byte[]>) c -> c.stringCommands().get(keys.iterator().next().getBytes()));
        assertThat(new String(raw, java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain("ana@exemplo.com");

        // Mudança feita por fora não aparece: a leitura veio do cache.
        sql.sql("update app_user set digest_active = true").update();
        assertThat(n.get("/api/me").body()).contains("\"digestActive\":false");
        // Mudança feita pelo app vale na hora.
        n.send("PUT", "/api/digest/subscription", "{\"active\":true}", "x-xsrf-token", n.cookies.get("XSRF-TOKEN"), "content-type", "application/json");
        assertThat(n.get("/api/me").body()).contains("\"digestActive\":true");
        // Cache estragado ou perdido: volta a ler do banco.
        redis.opsForValue().set(keys.iterator().next(), "lixo");
        assertThat(n.get("/api/documents").statusCode()).isEqualTo(200);
        redis.delete(keys);
        assertThat(n.get("/api/documents").statusCode()).isEqualTo(200);
    }

    @Test
    void answersOnlyToTheSiteItselfAcrossOrigins() throws Exception {
        String[] preflight = {"access-control-request-method", "POST", "access-control-request-headers", "x-xsrf-token"};
        var n = new Browser(port);
        for (String stranger : new String[] {"https://mau.com", "null", "http://localhost:5173.mau.com"}) {
            var refused = n.send("OPTIONS", "/api/documents", null, "origin", stranger, preflight[0], preflight[1]);
            assertThat(refused.statusCode()).as(stranger).isEqualTo(403);
            assertThat(refused.headers().firstValue("access-control-allow-origin")).isEmpty();
        }
        for (String allowed : new String[] {"http://localhost:5173", "https://parceiro.exemplo"}) {
            var accepted = n.send("OPTIONS", "/api/documents", null, "origin", allowed, preflight[0], preflight[1], preflight[2], preflight[3]);
            assertThat(accepted.headers().firstValue("access-control-allow-origin")).as(allowed).hasValue(allowed);
        }
    }

    @Test
    void reportsHealthWithoutSignIn() throws Exception {
        var response = new Browser(port).get("/api/health");
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).isEqualTo("{\"database\":true,\"redis\":true}");
    }

    @Test
    void googleLoginUsesStatePkceAndNonce() throws Exception {
        var n = new Browser(port);
        String authorization = Browser.location(n.get("/api/login/google"));
        assertThat(authorization).startsWith(SERVICES.url + "/autorizar").contains("code_challenge_method=S256", "nonce=", "state=", "prompt=select_account").doesNotContain("prompt=none");
        assertThat(Browser.parameter(authorization, "redirect_uri")).isEqualTo("http://localhost:5173/api/callback/google");
        String before = n.cookies.get("radar");
        assertThat(n.signIn(SERVICES, "google")).endsWith("#login-ok");
        assertThat(n.cookies.get("radar")).isNotNull().isNotEqualTo(before);
        assertThat(n.get("/api/me").body()).contains("ana@exemplo.com").doesNotContain("ai-key");
        assertThat(n.get("/api/account/sign-ins").body()).contains("Chrome, Windows", "google");
    }

    @Test
    void linkedinReachesTheSameAccountWithoutNonce() throws Exception {
        signedIn("ana@exemplo.com");
        var n = new Browser(port);
        assertThat(Browser.location(n.get("/api/login/linkedin"))).doesNotContain("nonce=");
        assertThat(n.signIn(SERVICES, "linkedin")).endsWith("#login-ok");
        assertThat(sql.sql("select count(*) from app_user").query(Integer.class).single()).isEqualTo(1);
    }

    @Test
    void refusesInvalidLogins() throws Exception {
        SERVICES.email = "estranho@exemplo.com";
        assertThat(new Browser(port).signIn(SERVICES, "google")).endsWith("#login-not-allowed");
        SERVICES.email = "ana@exemplo.com";
        SERVICES.emailVerified = "false";
        assertThat(new Browser(port).signIn(SERVICES, "google")).endsWith("#login-email-not-verified");
        SERVICES.emailVerified = "true";
        var n = new Browser(port);
        n.get("/api/login/google");
        assertThat(Browser.location(n.get("/api/callback/google?code=c&state=forjado"))).endsWith("#login-expired");
        assertThat(Browser.location(new Browser(port).get("/api/callback/google?code=c&state=x"))).endsWith("#login-expired");
        n.get("/api/login/google");
        SERVICES.nonce = "outro";
        String authorization = Browser.location(n.get("/api/login/google"));
        assertThat(Browser.location(n.get("/api/callback/google?code=c&state=" + java.net.URLEncoder.encode(Browser.parameter(authorization, "state"), "UTF-8")))).endsWith("#login-failed");
        assertThat(sql.sql("select count(*) from app_user").query(Integer.class).single()).isZero();
    }

@Test
    void ownerManagesWhoCanSignIn() throws Exception {
        var visitor = new Browser(port);
        assertThat(visitor.get("/api/account/allowed-emails").statusCode()).isEqualTo(401);

        // Ana é a primeira da reserva: é a dona. Bia entra, mas não gerencia a lista.
        var ana = signedIn("ana@exemplo.com");
        assertThat(ana.get("/api/me").body()).contains("\"owner\":true", "\"role\":\"admin\"");
        var bia = signedIn("bia@exemplo.com");
        assertThat(bia.get("/api/me").body()).contains("\"owner\":false", "\"role\":\"user\"");
        assertThat(bia.get("/api/account/allowed-emails").statusCode()).isEqualTo(403);
        assertThat(bia.post("/api/account/allowed-emails", "{\"email\":\"caio@exemplo.com\"}").statusCode()).isEqualTo(403);

        var list = ana.get("/api/account/allowed-emails");
        assertThat(list.statusCode()).isEqualTo(200);
        assertThat(list.body()).contains("ana@exemplo.com", "bia@exemplo.com", "\"removable\":false");

        // E-mail inválido e repetido são recusados sem detalhe interno.
        var invalid = ana.post("/api/account/allowed-emails", "{\"email\":\"nao-e-email\"}");
        assertThat(invalid.statusCode()).isEqualTo(400);
        assertThat(invalid.body()).contains("invalid_email").doesNotContain("ALLOWED");
        assertThat(ana.post("/api/account/allowed-emails", "{\"email\":\"BIA@exemplo.com\"}").statusCode()).isEqualTo(409);

        // Liberado pelo app, entra no próximo login, sem republicar.
        var added = ana.post("/api/account/allowed-emails", "{\"email\":\" Caio@Exemplo.com \"}");
        assertThat(added.statusCode()).isEqualTo(201);
        assertThat(added.body()).contains("caio@exemplo.com", "\"removable\":true");
        var caio = signedIn("caio@exemplo.com");
        assertThat(caio.get("/api/documents").statusCode()).isEqualTo(200);
        assertThat(caio.get("/api/account/allowed-emails").statusCode()).isEqualTo(403);

        // Quem está na reserva não sai pelo app.
        assertThat(ana.send("DELETE", "/api/account/allowed-emails/bia@exemplo.com", null, "x-xsrf-token", ana.cookies.get("XSRF-TOKEN")).statusCode()).isEqualTo(409);

        // Remover vale na hora, inclusive para a sessão aberta.
        assertThat(ana.send("DELETE", "/api/account/allowed-emails/caio@exemplo.com", null, "x-xsrf-token", ana.cookies.get("XSRF-TOKEN")).statusCode()).isEqualTo(204);
        assertThat(caio.get("/api/documents").statusCode()).isEqualTo(401);
        SERVICES.email = "caio@exemplo.com";
        assertThat(new Browser(port).signIn(SERVICES, "google")).endsWith("#login-not-allowed");
        assertThat(ana.send("DELETE", "/api/account/allowed-emails/caio@exemplo.com", null, "x-xsrf-token", ana.cookies.get("XSRF-TOKEN")).statusCode()).isEqualTo(404);
    }

    @Test
    void accessRequestsWaitForTheOwnerWithoutEnumeratingWhoIsIn() throws Exception {
        var ana = signedIn("ana@exemplo.com"); // dona
        var visitor = new Browser(port);
        visitor.get("/api/me"); // cookie do CSRF, como o app faz

        // Pedido novo: mesma resposta de sempre, e nada é liberado sozinho.
        var asked = visitor.post("/api/access-requests",
                "{\"name\":\"Caio Pedido\",\"email\":\" Novo@Exemplo.com \",\"reason\":\"Quero usar para buscar vaga.\",\"website\":\"\"}");
        assertThat(asked.statusCode()).isEqualTo(202);
        assertThat(asked.body()).isEqualTo("{\"status\":\"received\"}");
        SERVICES.email = "novo@exemplo.com";
        assertThat(new Browser(port).signIn(SERVICES, "google")).endsWith("#login-not-allowed");

        // Anti-enumeração: já liberada (bia), já pendente (novo) e honeypot respondem igualzinho.
        for (String body : new String[] {
                "{\"name\":\"Bia\",\"email\":\"bia@exemplo.com\",\"reason\":\"oi\"}",
                "{\"name\":\"Outro\",\"email\":\"novo@exemplo.com\",\"reason\":\"de novo\"}",
                "{\"name\":\"Robô\",\"email\":\"robo@exemplo.com\",\"reason\":\"spam\",\"website\":\"http://spam.example\"}"}) {
            var same = visitor.post("/api/access-requests", body);
            assertThat(same.statusCode()).isEqualTo(202);
            assertThat(same.body()).isEqualTo(asked.body());
        }
        assertThat(sql.sql("select count(*) from access_request where status = 'pending'").query(Integer.class).single())
                .isEqualTo(1);
        // Nome, e-mail e motivo não ficam em claro no banco.
        assertThat(new String(sql.sql("select content from access_request").query(byte[].class).single(),
                java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain("Caio", "novo@exemplo.com", "buscar vaga");

        // Inválido é genérico, sem detalhe interno.
        var invalid = visitor.post("/api/access-requests", "{\"name\":\"\",\"email\":\"nao-e-email\",\"reason\":\"\"}");
        assertThat(invalid.statusCode()).isEqualTo(400);
        assertThat(invalid.body()).contains("invalid_access_request").doesNotContain("ALLOWED", "allowed_email");

        // A dona foi avisada na central; quem não é dona não vê nem decide.
        assertThat(ana.get("/api/notifications").body())
                .contains("Pedido de acesso novo", "novo@exemplo.com", "\"route\":\"ajustes\"");
        var bia = signedIn("bia@exemplo.com");
        assertThat(bia.get("/api/account/access-requests").statusCode()).isEqualTo(403);
        assertThat(new Browser(port).get("/api/account/access-requests").statusCode()).isEqualTo(401);

        var pending = ana.get("/api/account/access-requests");
        assertThat(pending.statusCode()).isEqualTo(200);
        assertThat(pending.body()).contains("Caio Pedido", "novo@exemplo.com", "Quero usar para buscar vaga.");
        String id = pending.body().replaceAll("(?s).*\"id\":\"([^\"]+)\".*", "$1");
        assertThat(bia.post("/api/account/access-requests/" + id + "/approve", "{}").statusCode()).isEqualTo(403);

        // Recusar não libera e pedir de novo logo depois não cria outro pendente.
        assertThat(ana.post("/api/account/access-requests/" + id + "/reject", "{}").statusCode()).isEqualTo(204);
        assertThat(ana.get("/api/account/access-requests").body()).isEqualTo("[]");
        assertThat(visitor.post("/api/access-requests",
                "{\"name\":\"Caio\",\"email\":\"novo@exemplo.com\",\"reason\":\"insisto\"}").statusCode()).isEqualTo(202);
        assertThat(ana.get("/api/account/access-requests").body()).isEqualTo("[]");
        SERVICES.email = "novo@exemplo.com";
        assertThat(new Browser(port).signIn(SERVICES, "google")).endsWith("#login-not-allowed");

        // Aprovar libera na hora e o pedido sai da fila; decidir de novo é 404 genérico.
        visitor.post("/api/access-requests", "{\"name\":\"Duda\",\"email\":\"duda@exemplo.com\",\"reason\":\"Indicação.\"}");
        String dudaId = ana.get("/api/account/access-requests").body().replaceAll("(?s).*\"id\":\"([^\"]+)\".*", "$1");
        var approved = ana.post("/api/account/access-requests/" + dudaId + "/approve", "{}");
        assertThat(approved.statusCode()).isEqualTo(200);
        assertThat(approved.body()).contains("duda@exemplo.com", "\"removable\":true");
        assertThat(signedIn("duda@exemplo.com").get("/api/documents").statusCode()).isEqualTo(200);
        assertThat(ana.post("/api/account/access-requests/" + dudaId + "/approve", "{}").statusCode()).isEqualTo(404);
    }

    @Test
    void accessRequestRouteIsRateLimitedPerAddress() throws Exception {
        var visitor = new Browser(port);
        visitor.get("/api/me");
        String spam = "{\"name\":\"Robô\",\"email\":\"robo@exemplo.com\",\"reason\":\"spam\",\"website\":\"x\"}";
        int last = 0;
        for (int i = 0; i < 40 && last != 429; i++) {
            last = visitor.post("/api/access-requests", spam).statusCode();
        }
        assertThat(last).isEqualTo(429);
        assertThat(sql.sql("select count(*) from access_request").query(Integer.class).single()).isZero();
    }

    @Test
    void requiresCsrfTokenToWrite() throws Exception {
        var n = signedIn("ana@exemplo.com");
        String body = save("config/perfil", PROFILE);
        assertThat(n.send("POST", "/api/documents", body, "content-type", "application/json").statusCode()).isEqualTo(403);
        assertThat(n.send("POST", "/api/documents", body, "content-type", "application/json", "x-xsrf-token", "errado").statusCode()).isEqualTo(403);
        assertThat(n.post("/api/documents", body).statusCode()).isEqualTo(200);
    }

    @Test
    void isolatesAccountsAndEncryptsPersonalData() throws Exception {
        var ana = signedIn("ana@exemplo.com");
        assertThat(ana.post("/api/documents", save("config/perfil", PROFILE)).body()).contains("\"rejected\":0");
        assertThat(ana.post("/api/documents", save("curriculos/abc", "{\"vagaId\":\"x\",\"markdown\":\"# Ana Segredo\"}")).body()).contains("\"rejected\":0");
        var bia = signedIn("bia@exemplo.com");
        assertThat(bia.get("/api/documents").body()).isEqualTo("{\"documents\":{},\"next\":null}");
        assertThat(ana.get("/api/documents").body()).contains("Kafka", "Ana Segredo");
        var stored = String.join("", sql.sql("select content::text from document").query(String.class).list());
        assertThat(stored).doesNotContain("Kafka", "Ana Segredo");
        // Copiar o texto cifrado para outra conta não funciona.
        sql.sql("insert into document (user_id, path, content) select b.id, d.path, d.content from document d, app_user b where b.email = 'bia@exemplo.com' and d.path = 'curriculos/abc'").update();
        assertThat(bia.get("/api/documents").statusCode()).isEqualTo(500);
    }

    @Test
    void keepsEncryptedSessionsInRedisAndEndsThem() throws Exception {
        var n = signedIn("ana@exemplo.com");
        var keys = redis.keys("radar:session:sessions:*");
        assertThat(keys).isNotEmpty();
        byte[] raw = redis.execute((org.springframework.data.redis.core.RedisCallback<byte[]>) c -> c.hashCommands().hGetAll(keys.iterator().next().getBytes()).values().stream().reduce(new byte[0], (a, b) -> { byte[] r = java.util.Arrays.copyOf(a, a.length + b.length); System.arraycopy(b, 0, r, a.length, b.length); return r; }));
        assertThat(new String(raw, java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain("ana@exemplo.com");
        var other = signedIn("ana@exemplo.com");
        assertThat(n.post("/api/logout", "{}").statusCode()).isEqualTo(204);
        assertThat(n.get("/api/documents").statusCode()).isEqualTo(401);
        assertThat(other.get("/api/documents").statusCode()).isEqualTo(200);
        var third = signedIn("ana@exemplo.com");
        assertThat(other.post("/api/account/sign-out-everywhere", "{}").statusCode()).isEqualTo(204);
        assertThat(third.get("/api/documents").statusCode()).isEqualTo(401);
        assertThat(signedIn("ana@exemplo.com").get("/api/documents").statusCode()).isEqualTo(200);
    }

    @Test
    void rejectsMalformedAndExcessiveRequests() throws Exception {
        var n = signedIn("ana@exemplo.com");
        assertThat(n.post("/api/documents", "{\"changes\":[{\"action\":\"save\",\"path\":\"../x\",\"data\":{}},{\"action\":\"save\",\"path\":\"vagas/a\",\"data\":{\"url\":\"javascript:alert(1)\"}},{\"action\":\"save\",\"path\":\"vagas/b\",\"data\":[1]},{\"action\":\"x\",\"path\":\"vagas/c\"},null]}").body()).contains("\"rejected\":5");
        assertThat(n.post("/api/documents", "nada").statusCode()).isEqualTo(400);
        assertThat(n.get("/api/documents?after='%20or%201=1--").statusCode()).isEqualTo(200);
        assertThat(n.send("POST", "/api/documents", "x".repeat(4_600_000), "content-type", "application/json").statusCode()).isEqualTo(413);
        for (int i = 0; i < 40; i++) n.get("/api/cron");
        assertThat(n.get("/api/cron").statusCode()).isEqualTo(429);
    }

    @Test
    void paginatesLargeAccounts() throws Exception {
        var n = signedIn("ana@exemplo.com");
        for (int l = 0; l < 3; l++) {
            var ops = new StringBuilder("{\"changes\":[");
            for (int i = 0; i < 60; i++) ops.append(i > 0 ? "," : "").append("{\"action\":\"save\",\"path\":\"vagas/v").append(l).append("-").append(i).append("\",\"data\":{\"url\":\"https://a.com/").append(l).append(i).append("\",\"descricao\":\"").append("d".repeat(15_000)).append("\"}}");
            assertThat(n.post("/api/documents", ops.append("]}").toString()).statusCode()).isEqualTo(200);
        }
        String p1 = n.get("/api/documents").body(), next = p1.replaceAll("(?s).*\"next\":\"([^\"]+)\"}$", "$1");
        assertThat(p1.length()).isLessThan(4_000_000);
        assertThat(next).startsWith("vagas/");
        String p2 = n.get("/api/documents?after=" + next).body();
        assertThat(p2).endsWith("\"next\":null}");
        assertThat(p1.split("\"url\"").length + p2.split("\"url\"").length - 2).isEqualTo(180);
    }

    @Test
    void sendsOnlyNewMatchesInDailyDigest() throws Exception {
        var n = signedIn("ana@exemplo.com");
        n.post("/api/documents", save("config/perfil", PROFILE));
        SERVICES.jobs = "[" + ExternalServices.job(1, "Dev <b>Java</b>", "Java, Spring, AWS e Kafka") + "," + ExternalServices.job(2, "Dev Python", "Python, AWS, Kafka") + "," + ExternalServices.job(3, "Dev Java Jr", "Java") + "]";
        assertThat(n.get("/api/cron").statusCode()).isEqualTo(401);
        var auth = new String[] {"authorization", "Bearer cron-secret-123"};
        assertThat(n.get("/api/cron", auth).body()).contains("\"subscribers\":0");
        assertThat(n.send("PUT", "/api/digest/subscription", "{\"active\":true}", "x-xsrf-token", n.cookies.get("XSRF-TOKEN"), "content-type", "application/json").statusCode()).isEqualTo(204);
        SERVICES.emailStatus = 500;
        assertThat(n.get("/api/cron", auth).statusCode()).isEqualTo(500);
        SERVICES.emailStatus = 200;
        assertThat(n.get("/api/cron", auth).body()).contains("\"deliveries\":1");
        assertThat(n.get("/api/cron", auth).body()).contains("\"deliveries\":0");
        assertThat(SERVICES.emails).hasSize(2);
        assertThat(SERVICES.emails.get(1)).contains("ana@exemplo.com", "&lt;b&gt;Java", "job/1", "List-Unsubscribe").doesNotContain("job/2", "job/3", "2443c4\\\">Dev <b>Java");
        assertThat(n.get("/api/documents").body()).contains("job/1", "job/3", "avisos/m-").doesNotContain("job/2");
        // A rodada entra uma vez no histórico da conta, cifrada no banco.
        var center = n.get("/api/notifications").body();
        assertThat(center).contains("\"unread\":1", "Vaga compatível: Dev <b>Java</b>", "\"read\":false");
        assertThat(new String(sql.sql("select content from user_notification").query(byte[].class).single(),
                java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain("Dev");
        String notificationId = center.replaceAll("(?s).*\"id\":\"([^\"]+)\".*", "$1");
        var bia = signedIn("bia@exemplo.com");
        assertThat(bia.get("/api/notifications").body()).contains("\"unread\":0").doesNotContain("Dev");
        assertThat(bia.post("/api/notifications/" + notificationId + "/read", "{}").statusCode()).isEqualTo(404);
        assertThat(n.post("/api/notifications/" + notificationId + "/read", "{}").statusCode()).isEqualTo(204);
        assertThat(n.get("/api/notifications").body()).contains("\"unread\":0", "\"read\":true");
        // Limpar apaga só o histórico da própria conta: id alheio é 404 e o dela some.
        assertThat(bia.send("DELETE", "/api/notifications/" + notificationId, null, "x-xsrf-token", bia.cookies.get("XSRF-TOKEN")).statusCode()).isEqualTo(404);
        assertThat(n.send("DELETE", "/api/notifications/" + notificationId, null, "x-xsrf-token", n.cookies.get("XSRF-TOKEN")).statusCode()).isEqualTo(204);
        assertThat(n.get("/api/notifications").body()).contains("\"notifications\":[]", "\"unread\":0");
        assertThat(n.send("DELETE", "/api/notifications", null, "x-xsrf-token", n.cookies.get("XSRF-TOKEN")).statusCode()).isEqualTo(204);
        // Mesma busca em menos de 30 minutos vem do cache.
        assertThat(SERVICES.searches).isEqualTo(1);
        String t = SERVICES.emails.get(1).replaceAll("(?s).*unsubscribe\\?token=([0-9a-f-]{36}).*", "$1");
        var visitor = new Browser(port);
        assertThat(visitor.get("/api/unsubscribe?token=" + t).body()).contains("<form");
        assertThat(visitor.get("/api/unsubscribe?token=" + UUID.randomUUID()).body()).doesNotContain("<form");
        assertThat(visitor.send("POST", "/api/unsubscribe?token=" + t, "List-Unsubscribe=One-Click", "content-type", "application/x-www-form-urlencoded").statusCode()).isEqualTo(200);
        assertThat(visitor.get("/api/unsubscribe?token=" + t).body()).as("token usado não vale de novo").doesNotContain("<form");
        assertThat(n.get("/api/me").body()).contains("\"digestActive\":false");
    }

    @Test
    void findsRemoteJobsThroughMcp() throws Exception {
        var n = signedIn("ana@exemplo.com");
        n.post("/api/documents", save("config/perfil", PROFILE));
        SERVICES.jobs = "[]";
        SERVICES.mcpCalls.clear();
        SERVICES.remoteJobs = "[" + ExternalServices.remoteJob(1, "Senior Java Engineer", "Java, Spring, AWS and Kafka") + "," + ExternalServices.remoteJob(2, "Support Engineer", "Some Java") + "]";
        try {
            assertThat(n.post("/api/jobs/discover", "{}").body()).contains("\"newJobs\":1", "\"failedSearches\":0");
        } finally {
            SERVICES.remoteJobs = "[]";
        }
        assertThat(SERVICES.mcpCalls.getFirst()).startsWith("application/json, text/event-stream").contains("\"tools/call\"", "\"get_jobs\"", "\"brazil\"");
        assertThat(n.get("/api/documents").body()).contains("jobicy.com/jobs/1-dev", "Remota & Co", "\"fonte\": \"Jobicy\"").doesNotContain("jobs/2-dev");
    }

    @Test
    void readsOnlyLinksFromKnownSites() throws Exception {
        var n = signedIn("ana@exemplo.com");
        for (String url : new String[] {SERVICES.url + "/gupy", "https://localhost/job/1", "https://gupy.io.mau.com/job/1", "https://a.gupy.io:8443/job/1", "https://www.linkedin.com/jobs/view/4012345678"}) {
            assertThat(n.post("/api/jobs/read", "{\"url\":\"" + url + "\"}").statusCode()).as(url).isEqualTo(204);
        }
        assertThat(n.post("/api/jobs/read", "{}").statusCode()).isEqualTo(400);
    }

    @Test
    void relaysPromptsWithoutLeakingTheKey() throws Exception {
        var n = signedIn("ana@exemplo.com");
        assertThat(n.post("/api/assistant", "{\"prompt\":\"oi\"}").body()).contains("funcionando", "\"truncated\":false");
        assertThat(SERVICES.prompts.getFirst()).startsWith("Bearer ai-key").contains("muse-spark-1.3");
        assertThat(n.post("/api/assistant", "{\"prompt\":\"\"}").statusCode()).isEqualTo(400);
        n.post("/api/assistant", "{\"prompt\":\"oi\"}");
        n.post("/api/assistant", "{\"prompt\":\"oi\"}");
        assertThat(n.post("/api/assistant", "{\"prompt\":\"oi\"}").statusCode()).isEqualTo(429);
    }

    static String device(String endpoint) {
        return "{\"endpoint\":\"" + endpoint + "\",\"expirationTime\":null,\"keys\":{\"p256dh\":\"BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4\",\"auth\":\"BTBZMqHH6r4Tts7J_aSIgg\"}}";
    }

    int devices() {
        return sql.sql("select count(*) from push_subscription").query(Integer.class).single();
    }

    @Test
    void sendsPushEvenWithoutEmailAndForgetsDevicesThatLeft() throws Exception {
        var n = signedIn("ana@exemplo.com");
        String key = n.get("/api/push/key").body();
        assertThat(n.get("/api/push/key").body()).isEqualTo(key);
        assertThat(n.post("/api/push/subscribe", device(SERVICES.url + "/push/a")).statusCode()).isEqualTo(204);
        assertThat(n.post("/api/push/subscribe", device(SERVICES.url + "/push/a")).statusCode()).isEqualTo(204);
        assertThat(devices()).isEqualTo(1);
        assertThat(new String(sql.sql("select content from push_subscription").query(byte[].class).single(), java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain("/push/a");

        n.post("/api/documents", save("config/perfil", PROFILE));
        SERVICES.jobs = "[" + ExternalServices.job(1, "Dev Java", "Java, Spring, AWS e Kafka") + "]";
        var auth = new String[] {"authorization", "Bearer cron-secret-123"};
        SERVICES.pushStatus = 500;
        assertThat(n.get("/api/cron", auth).statusCode()).isEqualTo(500);
        SERVICES.pushStatus = 201;
        SERVICES.pushes.clear();
        assertThat(n.get("/api/cron", auth).body()).contains("\"deliveries\":1");
        assertThat(n.get("/api/cron", auth).body()).contains("\"deliveries\":0");
        assertThat(SERVICES.emails).isEmpty();
        assertThat(SERVICES.pushes).singleElement().asString().startsWith("vapid t=").contains(" aes128gcm ").doesNotContain("Dev Java");
        assertSignedBy(key, SERVICES.pushes.getFirst());

        SERVICES.pushStatus = 410;
        assertThat(n.post("/api/push/test", "{}").body()).contains("push_failed");
        assertThat(devices()).isZero();
    }

    void assertSignedBy(String keyResponse, String push) throws Exception {
        String key = keyResponse.replaceAll(".*\"publicKey\":\"([^\"]+)\".*", "$1");
        assertThat(push).contains(", k=" + key);
        byte[] point = java.util.Base64.getUrlDecoder().decode(key);
        var x = com.nimbusds.jose.util.Base64URL.encode(java.util.Arrays.copyOfRange(point, 1, 33));
        var y = com.nimbusds.jose.util.Base64URL.encode(java.util.Arrays.copyOfRange(point, 33, 65));
        var token = com.nimbusds.jwt.SignedJWT.parse(push.replaceAll("(?s)^vapid t=([^,]+),.*", "$1"));
        var publicKey = new com.nimbusds.jose.jwk.ECKey.Builder(com.nimbusds.jose.jwk.Curve.P_256, x, y).build();
        assertThat(token.verify(new com.nimbusds.jose.crypto.ECDSAVerifier(publicKey))).isTrue();
        assertThat(token.getJWTClaimsSet().getAudience()).containsExactly(SERVICES.url);
    }

    @Test
    void acceptsOnlyKnownPushServicesAndEndsPushWithTheSessions() throws Exception {
        var n = signedIn("ana@exemplo.com");
        for (String endpoint : new String[] {"http://169.254.169.254/latest", SERVICES.url + "@mau.com/", "https://mau.com/" + SERVICES.url, "", "::"}) {
            assertThat(n.post("/api/push/subscribe", device(endpoint)).body()).as(endpoint).contains("push_unsupported");
        }
        assertThat(n.post("/api/push/subscribe", "{\"endpoint\":\"" + SERVICES.url + "/push\"}").statusCode()).isEqualTo(400);

        n.post("/api/push/subscribe", device(SERVICES.url + "/push/a"));
        assertThat(n.post("/api/push/test", "{}").statusCode()).isEqualTo(204);
        // Outra conta que só conhece o endereço, sem as chaves do aparelho, não rouba a inscrição.
        var bia = signedIn("bia@exemplo.com");
        bia.post("/api/push/subscribe", device(SERVICES.url + "/push/a").replace("BTBZMqHH6r4Tts7J_aSIgg", "AAAAAAAAAAAAAAAAAAAAAA"));
        assertThat(n.post("/api/push/test", "{}").statusCode()).isEqualTo(204);
        // Outra pessoa entra no mesmo navegador: o aparelho passa a ser dela.
        bia.post("/api/push/subscribe", device(SERVICES.url + "/push/a"));
        assertThat(n.post("/api/push/test", "{}").body()).contains("push_failed");
        n.post("/api/push/unsubscribe", device(SERVICES.url + "/push/a"));
        assertThat(devices()).isEqualTo(1);
        assertThat(bia.post("/api/account/sign-out-everywhere", "{}").statusCode()).isEqualTo(204);
        assertThat(devices()).isZero();
    }

    @Test
    void sendsTestEmailAndDeletesAccount() throws Exception {
        var n = signedIn("ana@exemplo.com");
        SERVICES.emailStatus = 403;
        assertThat(n.post("/api/digest/test", "{}").body()).contains("email_recipient_refused");
        n.post("/api/documents", save("config/perfil", PROFILE));
        assertThat(n.send("DELETE", "/api/account", null, "x-xsrf-token", n.cookies.get("XSRF-TOKEN")).statusCode()).isEqualTo(204);
        assertThat(sql.sql("select (select count(*) from app_user) + (select count(*) from document) + (select count(*) from sign_in)").query(Integer.class).single()).isZero();
        assertThat(n.get("/api/documents").statusCode()).isEqualTo(401);
    }
}
