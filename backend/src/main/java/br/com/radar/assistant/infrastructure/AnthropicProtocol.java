package br.com.radar.assistant.infrastructure;

import br.com.radar.assistant.domain.GeneratedText;
import java.util.Map;
import tools.jackson.databind.JsonNode;

/** Messages API, do Claude. */
class AnthropicProtocol implements ChatProtocol {

    private static final int MAX_ANSWER_TOKENS = 16_000;

    @Override
    public String path() {
        return "/messages";
    }

    @Override
    public Map<String, String> headers(String apiKey) {
        return Map.of("x-api-key", apiKey, "anthropic-version", "2023-06-01");
    }

    @Override
    public Map<String, Object> body(String model, String prompt) {
        return Map.of(
                "model", model,
                "system", ChatProtocol.SYSTEM_GUARDRAILS,
                "max_tokens", MAX_ANSWER_TOKENS,
                "messages", ChatProtocol.userMessage(prompt));
    }

    @Override
    public GeneratedText read(JsonNode response) {
        var text = new StringBuilder();
        response.path("content").forEach(block -> text.append(block.path("text").asString("")));
        return new GeneratedText(text.toString(), "max_tokens".equals(response.path("stop_reason").asString("")));
    }
}
