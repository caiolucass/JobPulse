package br.com.radar.assistant.infrastructure;

import br.com.radar.assistant.domain.GeneratedText;
import java.util.Map;
import tools.jackson.databind.JsonNode;

/** Chat Completions, aceito por OpenAI, Muse, OpenRouter e muitos outros. */
class OpenAiProtocol implements ChatProtocol {

    @Override
    public String path() {
        return "/chat/completions";
    }

    @Override
    public Map<String, String> headers(String apiKey) {
        return apiKey.isEmpty() ? Map.of() : Map.of("authorization", "Bearer " + apiKey);
    }

    @Override
    public Map<String, Object> body(String model, String prompt) {
        return Map.of("model", model, "messages", ChatProtocol.systemAndUserMessages(prompt));
    }

    @Override
    public GeneratedText read(JsonNode response) {
        JsonNode choice = response.path("choices").path(0);
        return new GeneratedText(choice.path("message").path("content").asString(""), "length".equals(choice.path("finish_reason").asString("")));
    }
}
