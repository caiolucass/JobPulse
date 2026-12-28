package br.com.radar.notification.web;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.notification.infrastructure.WhatsAppProperties;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.json.JsonMapper;

class WhatsAppWebhookControllerTest {

    private final WhatsAppWebhookController controller = new WhatsAppWebhookController(
            null,
            new WhatsAppProperties("", "", "", "", "", "", "", "token-de-conferencia", "segredo"),
            JsonMapper.builder().build());

    @Test
    void devolveDesafioNoFormatoDaPlataforma() {
        var response = controller.verify("subscribe", "token-de-conferencia", "desafio_123-abc");
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isEqualTo("desafio_123-abc");
    }

    @Test
    void naoRefleteTextoLivreNoDesafio() {
        var response = controller.verify("subscribe", "token-de-conferencia", "<script>alert(1)</script>");
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(response.getBody()).isEmpty();
    }
}
