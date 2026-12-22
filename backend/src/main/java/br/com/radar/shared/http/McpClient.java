package br.com.radar.shared.http;

import java.net.URI;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/** Chama ferramentas de servidores MCP públicos, por Streamable HTTP. Só para ferramentas de leitura: tenta de novo se falhar. */
@Component
public class McpClient {

    private static final Logger log = LoggerFactory.getLogger(McpClient.class);
    private static final Duration TIMEOUT = Duration.ofSeconds(25);
    private static final String PROTOCOL = "2025-06-18";
    private static final Map<String, String> HEADERS = Map.of("accept", "application/json, text/event-stream", "mcp-protocol-version", PROTOCOL);

    private final JsonHttpClient http;

    McpClient(JsonHttpClient http) {
        this.http = http;
    }

    /** O resultado estruturado da ferramenta; vazio quando o servidor não responde ou recusa o pedido. */
    public Optional<JsonNode> read(URI server, String tool, Map<String, Object> arguments) {
        var request = Map.of("jsonrpc", "2.0", "id", 1, "method", "tools/call", "params", Map.of("name", tool, "arguments", arguments));
        var response = http.postIdempotent(server, TIMEOUT, HEADERS, request);
        JsonNode result = response.body().path("result");
        JsonNode content = result.path("structuredContent");
        if (!response.isSuccess() || result.path("isError").asBoolean(false) || !content.isObject()) {
            log.warn("MCP {} não atendeu {}: status {}", server.getHost(), tool, response.status());
            return Optional.empty();
        }
        return Optional.of(content);
    }
}
