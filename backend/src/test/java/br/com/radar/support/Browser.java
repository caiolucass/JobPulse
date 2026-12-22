package br.com.radar.support;

import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/** Um navegador mínimo: guarda cookies e devolve o token de CSRF, como o app faz. */
public final class Browser {
    public final Map<String, String> cookies = new HashMap<>();
    private final HttpClient http = HttpClient.newHttpClient();
    private final String base, ip = UUID.randomUUID().toString();

    public Browser(int port) {
        base = "http://localhost:" + port;
    }

    public HttpResponse<String> get(String path, String... headers) throws Exception {
        return send("GET", path, null, headers);
    }

    public HttpResponse<String> post(String path, String body) throws Exception {
        return send("POST", path, body, "x-xsrf-token", cookies.getOrDefault("XSRF-TOKEN", ""), "content-type", "application/json");
    }

    public HttpResponse<String> send(String method, String path, String body, String... headers) throws Exception {
        var b = HttpRequest.newBuilder(URI.create(base + path)).method(method, body == null ? BodyPublishers.noBody() : BodyPublishers.ofString(body)).header("x-real-ip", ip).header("user-agent", "Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36");
        if (headers.length > 0) b.headers(headers);
        if (!cookies.isEmpty()) b.header("cookie", String.join("; ", cookies.entrySet().stream().map(e -> e.getKey() + "=" + e.getValue()).toList()));
        var r = http.send(b.build(), HttpResponse.BodyHandlers.ofString());
        for (String c : r.headers().allValues("set-cookie")) {
            String[] kv = c.split(";", 2)[0].split("=", 2);
            if (kv[1].isEmpty() || c.contains("Max-Age=0")) cookies.remove(kv[0]);
            else cookies.put(kv[0], kv[1]);
        }
        return r;
    }

    public static String location(HttpResponse<String> r) {
        return r.headers().firstValue("location").orElse("");
    }

    public static String parameter(String url, String nome) {
        for (String p : URI.create(url).getRawQuery().split("&")) if (p.startsWith(nome + "=")) return URLDecoder.decode(p.substring(nome.length() + 1), StandardCharsets.UTF_8);
        return null;
    }

    /** Faz a ida e a volta do login e devolve para onde o app mandou. */
    public String signIn(ExternalServices services, String provider) throws Exception {
        String authorization = location(get("/api/login/" + provider));
        services.nonce = parameter(authorization, "nonce");
        services.clientId = provider + "-id";
        String result = location(get("/api/callback/" + provider + "?code=c&state=" + java.net.URLEncoder.encode(parameter(authorization, "state"), StandardCharsets.UTF_8)));
        get("/api/me");
        return result;
    }
}
