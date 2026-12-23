package br.com.radar.shared.http;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class JsonHttpClientTest {

    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    private final AtomicInteger requests = new AtomicInteger();
    private final JsonHttpClient http = new JsonHttpClient(JsonMapper.builder().build());
    private HttpServer server;
    private URI uri;
    private int failures;
    private int failureStatus = 503;
    private int bodyBytes = 2;

    @BeforeEach
    void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            int status = requests.incrementAndGet() <= failures ? failureStatus : 200;
            exchange.sendResponseHeaders(status, bodyBytes);
            exchange.getResponseBody().write(bodyBytes == 2 ? "{}".getBytes() : "x".repeat(bodyBytes).getBytes());
            exchange.close();
        });
        server.start();
        uri = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/");
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    @Test
    void retriesReadsThatFailedForAMoment() {
        failures = 2;
        assertThat(http.get(uri, TIMEOUT).isSuccess()).isTrue();
        assertThat(requests).hasValue(3);
    }

    @Test
    void retriesAPostThatTheOtherSideRecognizesAsRepeated() {
        failures = 2;
        assertThat(http.postIdempotent(uri, TIMEOUT, Map.of(), Map.of()).isSuccess()).isTrue();
        assertThat(requests).hasValue(3);
    }

    @Test
    void givesUpAfterThreeAttempts() {
        failures = 10;
        assertThat(http.get(uri, TIMEOUT).status()).isEqualTo(503);
        assertThat(requests).hasValue(3);
    }

    @Test
    void stopsCallingAFailingServiceAndComesBackLater() throws Exception {
        var guarded = new JsonHttpClient(JsonMapper.builder().build(), Duration.ofMillis(200));
        failures = 5;
        failureStatus = 500;
        for (int i = 0; i < 9; i++) {
            guarded.post(uri, TIMEOUT, Map.of(), Map.of());
        }
        assertThat(requests).as("abre depois de cinco falhas").hasValue(5);
        assertThat(guarded.post(uri, TIMEOUT, Map.of(), Map.of()).status()).isEqualTo(JsonHttpClient.NO_RESPONSE);
        Thread.sleep(300);
        assertThat(guarded.post(uri, TIMEOUT, Map.of(), Map.of()).isSuccess()).isTrue();
        assertThat(guarded.post(uri, TIMEOUT, Map.of(), Map.of()).isSuccess()).isTrue();
        assertThat(requests).hasValue(7);
    }

    @Test
    void aFailingServiceDoesNotSilenceAnotherOnTheSameServer() {
        failures = 5;
        failureStatus = 500;
        for (int i = 0; i < 9; i++) {
            http.post(uri.resolve("/push/a"), TIMEOUT, Map.of(), Map.of());
        }
        assertThat(requests).as("o disjuntor do push abriu").hasValue(5);
        assertThat(http.post(uri.resolve("/jobicy"), TIMEOUT, Map.of(), Map.of()).isSuccess()).isTrue();
        assertThat(http.post(uri.resolve("/push/b"), TIMEOUT, Map.of(), Map.of()).status()).isEqualTo(JsonHttpClient.NO_RESPONSE);
    }

    @Test
    void refusedRequestsDoNotOpenTheCircuit() {
        failures = 20;
        failureStatus = 401;
        for (int i = 0; i < 12; i++) {
            http.post(uri, TIMEOUT, Map.of(), Map.of());
        }
        assertThat(requests).hasValue(12);
    }

    @Test
    void refusesAResponseBiggerThanTheCeiling() {
        var capped = new JsonHttpClient(JsonMapper.builder().build(), Duration.ofMillis(200), 1024);
        bodyBytes = 4096;
        assertThat(capped.post(uri, TIMEOUT, Map.of(), Map.of()).status()).isEqualTo(JsonHttpClient.NO_RESPONSE);
    }

    @Test
    void neverRepeatsAnOrdinaryPostNorAPermanentFailure() {
        failures = 10;
        http.post(uri, TIMEOUT, Map.of(), Map.of());
        assertThat(requests).hasValue(1);
        failureStatus = 404;
        requests.set(0);
        http.get(uri, TIMEOUT);
        assertThat(requests).hasValue(1);
    }
}
