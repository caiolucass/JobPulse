package br.com.radar.shared.http;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.Flow;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.MissingNode;

/**
 * Pedidos a serviços de fora, com tempo máximo, nova tentativa quando é seguro e disjuntor por serviço.
 * Não segue redirecionamento: uma chave nunca vai para outro endereço.
 */
@Component
public class JsonHttpClient {

    public static final int NO_RESPONSE = 0;
    private static final Set<Integer> TRANSIENT_FAILURES = Set.of(NO_RESPONSE, 502, 503, 504);
    private static final Duration PAUSE_WHEN_OPEN = Duration.ofSeconds(30);
    private static final String USER_AGENT = "JobPulse/1.0 (+https://github.com/caiolucass/JobPulse)";
    private static final String EVENT_DATA = "data:";
    private static final int MAX_ATTEMPTS = 3;
    /** Teto da resposta de fora: página ou JSON maior que isso é recusado, sem encher a memória. */
    private static final int MAX_RESPONSE_BYTES = 8 * 1024 * 1024;
    private static final long FIRST_PAUSE_MILLIS = 200;

    public record Response(int status, JsonNode body) {

        static Response none() {
            return new Response(NO_RESPONSE, MissingNode.getInstance());
        }

        public boolean isSuccess() {
            return status / 100 == 2;
        }

        private boolean isServiceFailure() {
            return status == NO_RESPONSE || status >= 500;
        }
    }

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();
    private final JsonMapper json;
    private final ServiceCircuitBreakers breakers;
    private final int maxResponseBytes;

    @Autowired
    JsonHttpClient(JsonMapper json) {
        this(json, PAUSE_WHEN_OPEN);
    }

    JsonHttpClient(JsonMapper json, Duration pauseWhenOpen) {
        this(json, pauseWhenOpen, MAX_RESPONSE_BYTES);
    }

    JsonHttpClient(JsonMapper json, Duration pauseWhenOpen, int maxResponseBytes) {
        this.json = json;
        this.breakers = new ServiceCircuitBreakers(pauseWhenOpen, Response::isServiceFailure);
        this.maxResponseBytes = maxResponseBytes;
    }

    /** Falha passageira é tentada de novo: ler duas vezes não muda nada do outro lado. */
    public Response get(URI uri, Duration timeout) {
        return get(uri, timeout, Map.of());
    }

    public Response get(URI uri, Duration timeout, Map<String, String> headers) {
        HttpRequest.Builder request = HttpRequest.newBuilder(uri).timeout(timeout).header("accept", "application/json");
        headers.forEach(request::setHeader);
        return sendWithRetry(request);
    }

    /** Uma página pública, como texto; vazio se não vier uma página. Não é tentada de novo: a pessoa está esperando. */
    public Optional<String> getPage(URI uri, Duration timeout) {
        Response response = send(HttpRequest.newBuilder(uri).timeout(timeout).header("accept", "text/html").header("user-agent", USER_AGENT));
        return response.isSuccess() && response.body().isString() ? Optional.of(response.body().asString()) : Optional.empty();
    }

    public Response post(URI uri, Duration timeout, Map<String, String> headers, Object body) {
        return send(postRequest(uri, timeout, headers, "application/json", json.writeValueAsBytes(body)));
    }

    /** Só para pedidos que o outro lado reconhece como repetidos: aí tentar de novo é seguro. */
    public Response postIdempotent(URI uri, Duration timeout, Map<String, String> headers, Object body) {
        return sendWithRetry(postRequest(uri, timeout, headers, "application/json", json.writeValueAsBytes(body)));
    }

    public Response postBytes(URI uri, Duration timeout, Map<String, String> headers, byte[] body) {
        return send(postRequest(uri, timeout, headers, "application/octet-stream", body));
    }

    private static HttpRequest.Builder postRequest(URI uri, Duration timeout, Map<String, String> headers, String contentType, byte[] body) {
        HttpRequest.Builder request = HttpRequest.newBuilder(uri).timeout(timeout)
                .header("content-type", contentType)
                .header("accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofByteArray(body));
        headers.forEach(request::setHeader);
        return request;
    }

    private Response sendWithRetry(HttpRequest.Builder request) {
        Response response = send(request);
        for (int attempt = 1; attempt < MAX_ATTEMPTS && TRANSIENT_FAILURES.contains(response.status()); attempt++) {
            if (!pause(attempt)) {
                break;
            }
            response = send(request);
        }
        return response;
    }

    /** Espera crescente, com um pouco de acaso para que várias instâncias não voltem todas juntas. */
    private static boolean pause(int attempt) {
        try {
            Thread.sleep(FIRST_PAUSE_MILLIS * (1L << attempt) + ThreadLocalRandom.current().nextLong(FIRST_PAUSE_MILLIS));
            return true;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private Response send(HttpRequest.Builder builder) {
        HttpRequest request = builder.build();
        return breakers.call(request.uri(), () -> exchange(request));
    }

    private Response exchange(HttpRequest request) {
        try {
            HttpResponse<String> response = client.send(request, info -> new LimitedBody(maxResponseBytes, charsetOf(info)));
            boolean isPage = typeOf(response).startsWith("text/html");
            return new Response(response.statusCode(), isPage ? json.getNodeFactory().stringNode(response.body()) : parse(jsonOf(response)));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return Response.none();
        } catch (IOException e) {
            return Response.none();
        }
    }

    private static String typeOf(HttpResponse<String> response) {
        return response.headers().firstValue("content-type").orElse("");
    }

    /** Alguns serviços respondem como fluxo de eventos; o resultado vem no último. */
    private static String jsonOf(HttpResponse<String> response) {
        if (!typeOf(response).startsWith("text/event-stream")) {
            return response.body();
        }
        return response.body().lines().filter(line -> line.startsWith(EVENT_DATA)).reduce("", (previous, line) -> line.substring(EVENT_DATA.length()));
    }

    private JsonNode parse(String body) {
        try {
            return json.readTree(body);
        } catch (JacksonException e) {
            return MissingNode.getInstance();
        }
    }

    private static Charset charsetOf(HttpResponse.ResponseInfo info) {
        String type = info.headers().firstValue("content-type").orElse("");
        for (String part : type.split(";")) {
            String trimmed = part.strip();
            if (trimmed.toLowerCase().startsWith("charset=")) {
                try {
                    return Charset.forName(trimmed.substring("charset=".length()).strip().replace("\"", ""));
                } catch (RuntimeException e) {
                    return StandardCharsets.UTF_8;
                }
            }
        }
        return StandardCharsets.UTF_8;
    }

    /** Junta a resposta até o teto; passou dele, cancela e a chamada conta como sem resposta. */
    private static final class LimitedBody implements HttpResponse.BodySubscriber<String> {

        private final int maxBytes;
        private final Charset charset;
        private final ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        private final CompletableFuture<String> body = new CompletableFuture<>();
        private Flow.Subscription subscription;

        LimitedBody(int maxBytes, Charset charset) {
            this.maxBytes = maxBytes;
            this.charset = charset;
        }

        @Override
        public CompletionStage<String> getBody() {
            return body;
        }

        @Override
        public void onSubscribe(Flow.Subscription subscription) {
            this.subscription = subscription;
            subscription.request(Long.MAX_VALUE);
        }

        @Override
        public void onNext(java.util.List<ByteBuffer> items) {
            for (ByteBuffer item : items) {
                int size = item.remaining();
                if (bytes.size() + size > maxBytes) {
                    subscription.cancel();
                    body.completeExceptionally(new IOException("Resposta maior que o teto"));
                    return;
                }
                byte[] chunk = new byte[size];
                item.get(chunk);
                bytes.writeBytes(chunk);
            }
        }

        @Override
        public void onError(Throwable error) {
            body.completeExceptionally(error);
        }

        @Override
        public void onComplete() {
            body.complete(bytes.toString(charset));
        }
    }
}
