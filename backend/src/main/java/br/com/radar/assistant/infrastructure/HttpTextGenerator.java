package br.com.radar.assistant.infrastructure;

import br.com.radar.assistant.domain.GeneratedText;
import br.com.radar.assistant.domain.TextGenerationException;
import br.com.radar.assistant.domain.TextGenerationException.Reason;
import br.com.radar.assistant.domain.TextGenerator;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.time.Duration;
import java.util.Optional;
import org.springframework.stereotype.Component;

/** Fala com o Claude ou com qualquer serviço no formato da OpenAI. A chave não sai do servidor. */
@Component
class HttpTextGenerator implements TextGenerator {

    private static final Duration TIMEOUT = Duration.ofSeconds(280);

    private final JsonHttpClient http;
    private final AssistantProperties properties;

    HttpTextGenerator(JsonHttpClient http, AssistantProperties properties) {
        this.http = http;
        this.properties = properties;
    }

    @Override
    public Optional<String> model() {
        return properties.isConfigured() ? Optional.of(properties.model()) : Optional.empty();
    }

    @Override
    public GeneratedText generate(String prompt) {
        URI service = properties.baseUri();
        ChatProtocol protocol = ChatProtocol.of(service.getHost());
        var response = http.post(URI.create(service + protocol.path()), TIMEOUT, protocol.headers(properties.trimmedKey()), protocol.body(properties.model(), prompt));
        if (!response.isSuccess()) {
            throw new TextGenerationException(reason(response.status()));
        }
        GeneratedText generated = protocol.read(response.body());
        if (generated.text().isBlank()) {
            throw new TextGenerationException(Reason.EMPTY);
        }
        return generated;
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
