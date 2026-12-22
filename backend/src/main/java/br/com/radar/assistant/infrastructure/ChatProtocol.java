package br.com.radar.assistant.infrastructure;

import br.com.radar.assistant.domain.GeneratedText;
import java.util.List;
import java.util.Map;
import tools.jackson.databind.JsonNode;

/** Formato de um serviço de IA: como pedir e como ler a resposta. */
interface ChatProtocol {

    String path();

    Map<String, String> headers(String apiKey);

    Map<String, Object> body(String model, String prompt);

    /** Texto vazio quando a resposta não trouxe nenhum. */
    GeneratedText read(JsonNode response);

    static ChatProtocol of(String host) {
        return "api.anthropic.com".equals(host) ? new AnthropicProtocol() : new OpenAiProtocol();
    }

    static List<Map<String, String>> userMessage(String prompt) {
        return List.of(Map.of("role", "user", "content", prompt));
    }
}
