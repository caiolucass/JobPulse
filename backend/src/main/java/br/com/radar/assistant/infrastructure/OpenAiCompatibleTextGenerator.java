package br.com.radar.assistant.infrastructure;

import br.com.radar.assistant.domain.GeneratedText;
import br.com.radar.assistant.domain.TextGenerationException;
import br.com.radar.assistant.domain.TextGenerationException.Reason;
import br.com.radar.assistant.domain.TextGenerator;
import br.com.radar.shared.http.JsonHttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import tools.jackson.databind.JsonNode;

/** Fala com qualquer serviço no formato da OpenAI, como o Muse e o OpenRouter. A chave não sai do servidor. */
@Component
class OpenAiCompatibleTextGenerator implements TextGenerator {

    private static final Duration TIMEOUT = Duration.ofSeconds(280);

    private final JsonHttpClient http;
    private final AssistantProperties properties;

    OpenAiCompatibleTextGenerator(JsonHttpClient http, AssistantProperties properties) {
        this.http = http;
        this.properties = properties;
    }

    @Override
    public Optional<String> model() {
        return properties.isConfigured() ? Optional.of(properties.model()) : Optional.empty();
    }

    @Override
    public GeneratedText generate(String prompt) {
        Map<String, Object> body = Map.of("model", properties.model(), "messages", List.of(Map.of("role", "user", "content", prompt)));
        var response = http.post(properties.completionsUri(), TIMEOUT, headers(), body);
        if (!response.isSuccess()) {
            throw new TextGenerationException(reason(response.status()));
        }
        return read(response.body().path("choices").path(0));
    }

    private Map<String, String> headers() {
        return StringUtils.hasText(properties.apiKey()) ? Map.of("authorization", "Bearer " + properties.apiKey().strip()) : Map.of();
    }

    private static GeneratedText read(JsonNode choice) {
        String text = choice.path("message").path("content").asString("");
        if (text.isBlank()) {
            throw new TextGenerationException(Reason.EMPTY);
        }
        return new GeneratedText(text, "length".equals(choice.path("finish_reason").asString("")));
    }

    private static Reason reason(int status) {
        return switch (status) {
            case 401, 403 -> Reason.INVALID_KEY;
            case 402 -> Reason.NO_CREDIT;
            case 404 -> Reason.UNKNOWN_MODEL;
            case 429 -> Reason.RATE_LIMITED;
            default -> Reason.UNAVAILABLE;
        };
    }
}
