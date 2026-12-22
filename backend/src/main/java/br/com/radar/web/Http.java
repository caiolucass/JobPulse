package br.com.radar.web;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.MissingNode;

/** Pedidos a serviços de fora. Não segue redirecionamento: uma chave nunca vai para outro endereço. */
@Component
public class Http {
    public record Resposta(int status, JsonNode corpo) {}

    private final HttpClient cliente = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).followRedirects(HttpClient.Redirect.NEVER).build();
    private final JsonMapper json;

    Http(JsonMapper json) {
        this.json = json;
    }

    /** corpo nulo = GET. Status 0 = não respondeu. */
    public Resposta pedir(URI para, Duration espera, Map<String, String> cabecalhos, Object corpo) {
        var b = HttpRequest.newBuilder(para).timeout(espera).header("accept", "application/json");
        cabecalhos.forEach(b::header);
        if (corpo != null) b.header("content-type", "application/json").POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corpo)));
        try {
            var r = cliente.send(b.build(), HttpResponse.BodyHandlers.ofString());
            JsonNode j;
            try {
                j = json.readTree(r.body());
            } catch (JacksonException e) {
                j = MissingNode.getInstance();
            }
            return new Resposta(r.statusCode(), j);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return new Resposta(0, MissingNode.getInstance());
        } catch (IOException e) {
            return new Resposta(0, MissingNode.getInstance());
        }
    }
}
