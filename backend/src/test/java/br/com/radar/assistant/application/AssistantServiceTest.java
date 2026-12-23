package br.com.radar.assistant.application;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.assistant.domain.GeneratedText;
import br.com.radar.assistant.domain.TextGenerator;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AssistantServiceTest {

    @Test
    void countsTheAccountAndTheGlobalCeiling() {
        List<String> counted = new ArrayList<>();
        TextGenerator generator = new TextGenerator() {
            @Override
            public Optional<String> model() {
                return Optional.of("modelo");
            }

            @Override
            public GeneratedText generate(String prompt) {
                return new GeneratedText("ok", false);
            }
        };
        var assistant = new AssistantService(generator, (name, limit, window) -> counted.add(name + "=" + limit), 60, 200);
        assistant.ask(UUID.randomUUID(), "oi");
        assertThat(counted).hasSize(2);
        assertThat(counted.get(0)).endsWith("=60");
        assertThat(counted.get(1)).startsWith("assistant:all:").endsWith("=200");
    }
}
