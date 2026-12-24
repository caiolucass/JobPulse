package br.com.radar.support;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;

/** Google, LinkedIn, Gupy, Resend e IA de mentira, num processo local. Os tokens são assinados de verdade. */
public final class ExternalServices {
    private final HttpServer server;
    public final String url;
    public final List<String> emails = new CopyOnWriteArrayList<>();
    public final List<String> prompts = new CopyOnWriteArrayList<>();
    public volatile String email = "ana@exemplo.com";
    public volatile String nonce;
    public volatile String emailVerified = "true";
    public volatile String clientId = "google-id";
    public volatile String jobs = "[]";
    public volatile String remoteJobs = "[]";
    public final List<String> mcpCalls = new CopyOnWriteArrayList<>();
    public volatile int emailStatus = 200;
    public final List<String> pushes = new CopyOnWriteArrayList<>();
    public volatile int pushStatus = 201;
    public volatile int searches;
    private final RSAKey key;

    public ExternalServices() throws Exception {
        key = new RSAKeyGenerator(2048).keyID("k1").generate();
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        url = "http://127.0.0.1:" + server.getAddress().getPort();
        server.createContext("/jwks", x -> respond(x, 200, new JWKSet(key.toPublicJWK()).toString()));
        server.createContext("/token", x -> respond(x, 200, "{\"access_token\":\"t\",\"token_type\":\"Bearer\",\"expires_in\":600,\"id_token\":\"" + idToken() + "\"}"));
        server.createContext("/userinfo", x -> respond(x, 200, "{\"sub\":\"" + email + "\",\"name\":\"Ana\",\"email\":\"" + email + "\",\"email_verified\":" + emailVerified + "}"));
        server.createContext("/gupy", x -> { searches++; respond(x, 200, "{\"data\":" + jobs + "}"); });
        server.createContext("/jobicy", x -> { mcpCalls.add(x.getRequestHeaders().getFirst("accept") + " " + readBody(x)); respond(x, 200, "text/event-stream", "event: message\ndata: {\"jsonrpc\":\"2.0\",\"id\":1,\"result\":{\"content\":[],\"structuredContent\":{\"jobs\":" + remoteJobs + "}}}\n\n"); });
        server.createContext("/himalayas", x -> respond(x, 200, "{\"jobs\":[]}"));
        server.createContext("/ats", x -> respond(x, 200, "{\"jobs\":[]}"));
        server.createContext("/email", x -> { emails.add(readBody(x)); respond(x, emailStatus, "{}"); });
        server.createContext("/push", x -> { pushes.add(x.getRequestHeaders().getFirst("authorization") + " " + x.getRequestHeaders().getFirst("content-encoding") + " " + readBody(x)); respond(x, pushStatus, ""); });
        server.createContext("/ai/v1/chat/completions", x -> { prompts.add(x.getRequestHeaders().getFirst("authorization") + " " + readBody(x)); respond(x, 200, "{\"choices\":[{\"message\":{\"content\":\"funcionando\"},\"finish_reason\":\"stop\"}]}"); });
        // Sem executor próprio, uma conexão aberta seguraria todos os serviços de mentira.
        server.setExecutor(Executors.newCachedThreadPool());
        server.start();
    }

    public static String job(int number, String title, String description) {
        return "{\"jobUrl\":\"https://acme.gupy.io/job/" + number + "\",\"name\":\"" + title + "\",\"careerPageName\":\"Acme\",\"workplaceType\":\"remote\",\"city\":\"\",\"state\":\"\",\"publishedDate\":\"" + LocalDate.now() + "T10:00:00Z\",\"description\":\"" + description + "\"}";
    }

    public static String remoteJob(int number, String title, String description) {
        return "{\"url\":\"https://jobicy.com/jobs/" + number + "-dev\",\"jobTitle\":\"" + title + "\",\"companyName\":\"Remota &amp; Co\",\"jobGeo\":\"Brazil\",\"pubDate\":\"" + LocalDate.now() + "T10:00:00+00:00\",\"jobDescription\":\"" + description + "\"}";
    }

    private String idToken() {
        try {
            var c = new JWTClaimsSet.Builder().issuer("https://issuer.test").subject(email).audience(clientId).issueTime(Date.from(Instant.now())).expirationTime(Date.from(Instant.now().plusSeconds(300)));
            if (nonce != null) c.claim("nonce", nonce);
            var j = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("k1").build(), c.build());
            j.sign(new RSASSASigner(key));
            return j.serialize();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String readBody(HttpExchange x) throws java.io.IOException {
        return new String(x.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    }

    private static void respond(HttpExchange x, int status, String t) throws java.io.IOException {
        respond(x, status, "application/json", t);
    }

    private static void respond(HttpExchange x, int status, String type, String t) throws java.io.IOException {
        byte[] b = t.getBytes(StandardCharsets.UTF_8);
        x.getResponseHeaders().set("content-type", type);
        x.sendResponseHeaders(status, b.length);
        try (var o = x.getResponseBody()) {
            o.write(b);
        }
    }
}
