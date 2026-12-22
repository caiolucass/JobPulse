package br.com.radar;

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

/** Google, LinkedIn, Gupy, Resend e IA de mentira, num servidor local. Os tokens são assinados de verdade. */
final class Vizinhos {
    final HttpServer servidor;
    final String url;
    final List<String> emails = new CopyOnWriteArrayList<>();
    final List<String> pedidosIa = new CopyOnWriteArrayList<>();
    volatile String email = "ana@exemplo.com", nonce, verificado = "true", cliente = "google-id", vagas = "[]";
    volatile int statusEmail = 200;
    volatile int buscas;
    private final RSAKey chave;

    Vizinhos() throws Exception {
        chave = new RSAKeyGenerator(2048).keyID("k1").generate();
        servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        url = "http://127.0.0.1:" + servidor.getAddress().getPort();
        servidor.createContext("/jwks", x -> responder(x, 200, new JWKSet(chave.toPublicJWK()).toString()));
        servidor.createContext("/token", x -> responder(x, 200, "{\"access_token\":\"t\",\"token_type\":\"Bearer\",\"expires_in\":600,\"id_token\":\"" + idToken() + "\"}"));
        servidor.createContext("/perfil", x -> responder(x, 200, "{\"sub\":\"" + email + "\",\"name\":\"Ana\",\"email\":\"" + email + "\",\"email_verified\":" + verificado + "}"));
        servidor.createContext("/gupy", x -> { buscas++; responder(x, 200, "{\"data\":" + vagas + "}"); });
        servidor.createContext("/email", x -> { emails.add(corpo(x)); responder(x, statusEmail, "{}"); });
        servidor.createContext("/ia/v1/chat/completions", x -> { pedidosIa.add(x.getRequestHeaders().getFirst("authorization") + " " + corpo(x)); responder(x, 200, "{\"choices\":[{\"message\":{\"content\":\"funcionando\"},\"finish_reason\":\"stop\"}]}"); });
        servidor.start();
    }

    static String vaga(int n, String cargo, String descricao) {
        return "{\"jobUrl\":\"https://acme.gupy.io/job/" + n + "\",\"name\":\"" + cargo + "\",\"careerPageName\":\"Acme\",\"workplaceType\":\"remote\",\"city\":\"\",\"state\":\"\",\"publishedDate\":\"" + LocalDate.now() + "T10:00:00Z\",\"description\":\"" + descricao + "\"}";
    }

    private String idToken() {
        try {
            var c = new JWTClaimsSet.Builder().issuer("https://emissor.teste").subject(email).audience(cliente).issueTime(Date.from(Instant.now())).expirationTime(Date.from(Instant.now().plusSeconds(300)));
            if (nonce != null) c.claim("nonce", nonce);
            var j = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("k1").build(), c.build());
            j.sign(new RSASSASigner(chave));
            return j.serialize();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String corpo(HttpExchange x) throws java.io.IOException {
        return new String(x.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    }

    private static void responder(HttpExchange x, int status, String t) throws java.io.IOException {
        byte[] b = t.getBytes(StandardCharsets.UTF_8);
        x.getResponseHeaders().set("content-type", "application/json");
        x.sendResponseHeaders(status, b.length);
        try (var o = x.getResponseBody()) {
            o.write(b);
        }
    }
}
