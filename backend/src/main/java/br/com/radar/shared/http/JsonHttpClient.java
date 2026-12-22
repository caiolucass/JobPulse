package br.com.radar.shared.http;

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
public class JsonHttpClient {

    public static final int NO_RESPONSE = 0;

    public record Response(int status, JsonNode body) {

        static Response none() {
            return new Response(NO_RESPONSE, MissingNode.getInstance());
        }

        public boolean isSuccess() {
            return status / 100 == 2;
        }
    }

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();
    private final JsonMapper json;

    JsonHttpClient(JsonMapper json) {
        this.json = json;
    }

    public Response get(URI uri, Duration timeout) {
        return send(HttpRequest.newBuilder(uri).timeout(timeout));
    }

    public Response post(URI uri, Duration timeout, Map<String, String> headers, Object body) {
        return post(uri, timeout, headers, "application/json", json.writeValueAsBytes(body));
    }

    public Response postBytes(URI uri, Duration timeout, Map<String, String> headers, byte[] body) {
        return post(uri, timeout, headers, "application/octet-stream", body);
    }

    private Response post(URI uri, Duration timeout, Map<String, String> headers, String contentType, byte[] body) {
        HttpRequest.Builder request = HttpRequest.newBuilder(uri).timeout(timeout)
                .header("content-type", contentType)
                .POST(HttpRequest.BodyPublishers.ofByteArray(body));
        headers.forEach(request::header);
        return send(request);
    }

    private Response send(HttpRequest.Builder request) {
        try {
            HttpResponse<String> response = client.send(request.header("accept", "application/json").build(), HttpResponse.BodyHandlers.ofString());
            return new Response(response.statusCode(), parse(response.body()));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Response.none();
        } catch (IOException e) {
            return Response.none();
        }
    }

    private JsonNode parse(String body) {
        try {
            return json.readTree(body);
        } catch (JacksonException e) {
            return MissingNode.getInstance();
        }
    }
}
