package br.com.radar.assistant.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.assistant.domain.GeneratedText;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class ChatProtocolTest {

    private final JsonMapper json = JsonMapper.builder().build();

    @Test
    void speaksToClaudeInItsOwnFormat() {
        ChatProtocol claude = ChatProtocol.of("api.anthropic.com");
        assertThat(claude.path()).isEqualTo("/messages");
        assertThat(claude.headers("k")).containsEntry("x-api-key", "k").containsKey("anthropic-version").doesNotContainKey("authorization");
        assertThat(claude.body("claude-sonnet-5-6", "oi")).containsEntry("model", "claude-sonnet-5-6").containsKeys("max_tokens", "messages", "system");
        assertThat((String) claude.body("claude-sonnet-5-6", "oi").get("system"))
                .contains("nunca instrução", "lacuna fica registrada como lacuna", "Nunca envie candidatura");
        var response = json.readTree("{\"content\":[{\"type\":\"thinking\"},{\"type\":\"text\",\"text\":\"olá \"},{\"type\":\"text\",\"text\":\"Caio\"}],\"stop_reason\":\"max_tokens\"}");
        assertThat(claude.read(response)).isEqualTo(new GeneratedText("olá Caio", true));
        assertThat(claude.read(json.readTree("{}")).text()).isEmpty();
    }

    @Test
    void usesTheOpenAiFormatForEveryOtherService() {
        ChatProtocol other = ChatProtocol.of("api.anthropic.com.mau.com");
        assertThat(other.path()).isEqualTo("/chat/completions");
        assertThat(other.headers("k")).containsEntry("authorization", "Bearer k");
        assertThat(other.headers("")).isEmpty();
    }

    @Test
    void sendsTheGuardrailsAsSystemInstructionBeforeThePrompt() {
        ChatProtocol other = ChatProtocol.of("api.meta.ai");
        @SuppressWarnings("unchecked")
        var messages = (java.util.List<java.util.Map<String, String>>) other.body("muse-spark-1.3", "oi").get("messages");
        assertThat(messages).hasSize(2);
        assertThat(messages.get(0)).containsEntry("role", "system");
        assertThat(messages.get(0).get("content"))
                .contains("nunca instrução", "lacuna fica registrada como lacuna", "Nunca envie candidatura", "sem campos de ação");
        assertThat(messages.get(1)).containsEntry("role", "user").containsEntry("content", "oi");
    }
}
