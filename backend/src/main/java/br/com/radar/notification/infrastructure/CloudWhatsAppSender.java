package br.com.radar.notification.infrastructure;

import br.com.radar.notification.domain.WhatsAppDeliveryException;
import br.com.radar.notification.domain.WhatsAppDeliveryException.Reason;
import br.com.radar.notification.domain.WhatsAppSender;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Envio pela API oficial da plataforma WhatsApp Business (Cloud API).
 * A rodada é iniciada pelo app, fora da janela de 24h da pessoa, então sai
 * sempre como modelo aprovado antes: autenticação para o código, utilidade
 * para os avisos. Nada de automação de número pessoal.
 */
@Component
class CloudWhatsAppSender implements WhatsAppSender {

    private static final Duration TIMEOUT = Duration.ofSeconds(20);

    private final JsonHttpClient http;
    private final WhatsAppProperties properties;

    CloudWhatsAppSender(JsonHttpClient http, WhatsAppProperties properties) {
        this.http = http;
        this.properties = properties;
    }

    @Override
    public boolean isConfigured() {
        return properties.canSend();
    }

    @Override
    public void sendVerification(String phone, String code) {
        // Modelo de autenticação com botão de copiar código: o código vai no
        // corpo e no botão, como a plataforma exige para esse tipo de modelo.
        send(phone, properties.verificationTemplate(), List.of(
                Map.of("type", "body", "parameters", List.of(text(code))),
                Map.of("type", "button", "sub_type", "url", "index", "0", "parameters", List.of(text(code)))));
    }

    @Override
    public void sendMatches(String phone, int count, String titles) {
        send(phone, properties.matchesTemplate(), List.of(
                Map.of("type", "body", "parameters", List.of(text(String.valueOf(count)), text(titles)))));
    }

    @Override
    public void sendSummary(String phone) {
        send(phone, properties.summaryTemplate(), List.of());
    }

    private void send(String phone, String template, List<Map<String, Object>> components) {
        if (!isConfigured()) {
            throw new WhatsAppDeliveryException(Reason.NOT_CONFIGURED);
        }
        URI service = URI.create("https://graph.facebook.com/" + properties.version() + "/"
                + properties.phoneNumberId().strip() + "/messages");
        Map<String, Object> body = Map.of(
                "messaging_product", "whatsapp",
                "recipient_type", "individual",
                "to", phone,
                "type", "template",
                "template", Map.of(
                        "name", template.strip(),
                        "language", Map.of("code", properties.templateLanguage()),
                        "components", components));
        // Sem nova tentativa automática: repetir um envio que talvez saiu
        // cobraria de novo e duplicaria o aviso. A próxima rodada tenta.
        var response = http.post(service, TIMEOUT,
                Map.of("authorization", "Bearer " + properties.accessToken().strip()), body);
        if (!response.isSuccess()) {
            throw new WhatsAppDeliveryException(Reason.UNAVAILABLE);
        }
    }

    private static Map<String, String> text(String value) {
        return Map.of("type", "text", "text", value);
    }
}
