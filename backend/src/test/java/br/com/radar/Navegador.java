package br.com.radar;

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
final class Navegador {
    final Map<String, String> cookies = new HashMap<>();
    private final HttpClient http = HttpClient.newHttpClient();
    private final String base, ip = UUID.randomUUID().toString();

    Navegador(int porta) {
        base = "http://localhost:" + porta;
    }

    HttpResponse<String> get(String caminho, String... cabecalhos) throws Exception {
        return enviar("GET", caminho, null, cabecalhos);
    }

    HttpResponse<String> post(String caminho, String corpo) throws Exception {
        return enviar("POST", caminho, corpo, "x-xsrf-token", cookies.getOrDefault("XSRF-TOKEN", ""), "content-type", "application/json");
    }

    HttpResponse<String> enviar(String metodo, String caminho, String corpo, String... cabecalhos) throws Exception {
        var b = HttpRequest.newBuilder(URI.create(base + caminho)).method(metodo, corpo == null ? BodyPublishers.noBody() : BodyPublishers.ofString(corpo)).header("x-real-ip", ip).header("user-agent", "Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36");
        if (cabecalhos.length > 0) b.headers(cabecalhos);
        if (!cookies.isEmpty()) b.header("cookie", String.join("; ", cookies.entrySet().stream().map(e -> e.getKey() + "=" + e.getValue()).toList()));
        var r = http.send(b.build(), HttpResponse.BodyHandlers.ofString());
        for (String c : r.headers().allValues("set-cookie")) {
            String[] kv = c.split(";", 2)[0].split("=", 2);
            if (kv[1].isEmpty() || c.contains("Max-Age=0")) cookies.remove(kv[0]);
            else cookies.put(kv[0], kv[1]);
        }
        return r;
    }

    static String para(HttpResponse<String> r) {
        return r.headers().firstValue("location").orElse("");
    }

    static String parametro(String url, String nome) {
        for (String p : URI.create(url).getRawQuery().split("&")) if (p.startsWith(nome + "=")) return URLDecoder.decode(p.substring(nome.length() + 1), StandardCharsets.UTF_8);
        return null;
    }

    /** Faz a ida e a volta do login e devolve para onde o app mandou. */
    String entrar(Vizinhos v, String provedor) throws Exception {
        String ida = para(get("/api/entrar/" + provedor));
        v.nonce = parametro(ida, "nonce");
        v.cliente = provedor + "-id";
        String volta = para(get("/api/volta/" + provedor + "?code=c&state=" + java.net.URLEncoder.encode(parametro(ida, "state"), StandardCharsets.UTF_8)));
        get("/api/eu");
        return volta;
    }
}
