package br.com.radar.notification.infrastructure;

import br.com.radar.notification.domain.Email;
import br.com.radar.notification.domain.EmailDeliveryException;
import br.com.radar.notification.domain.EmailDeliveryException.Reason;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
class ResendEmailSender implements EmailSender {

    private static final Duration TIMEOUT = Duration.ofSeconds(20);
    private static final int FORBIDDEN = 403;

    private final JsonHttpClient http;
    private final EmailProperties properties;

    ResendEmailSender(JsonHttpClient http, EmailProperties properties) {
        this.http = http;
        this.properties = properties;
    }

    @Override
    public boolean isConfigured() {
        return StringUtils.hasText(properties.apiKey());
    }

    @Override
    public void send(Email email) {
        if (!isConfigured()) {
            throw new EmailDeliveryException(Reason.NOT_CONFIGURED);
        }
        URI service = URI.create(properties.url());
        // Com a chave de repetição, o Resend não entrega duas vezes.
        var response = email.idempotencyKey().isPresent()
                ? http.postIdempotent(service, TIMEOUT, headers(email), body(email))
                : http.post(service, TIMEOUT, headers(email), body(email));
        if (!response.isSuccess()) {
            // Sem domínio próprio, o Resend responde 403 para destinatário que não seja o dono da conta.
            throw new EmailDeliveryException(response.status() == FORBIDDEN ? Reason.RECIPIENT_REFUSED : Reason.UNAVAILABLE);
        }
    }

    private Map<String, String> headers(Email email) {
        Map<String, String> headers = new HashMap<>();
        headers.put("authorization", "Bearer " + properties.apiKey().strip());
        email.idempotencyKey().ifPresent(key -> headers.put("idempotency-key", key));
        return headers;
    }

    private Map<String, Object> body(Email email) {
        return Map.of(
                "from", properties.from(),
                "to", List.of(email.to()),
                "subject", email.subject(),
                "html", email.html(),
                "text", email.text(),
                "headers", Map.of("List-Unsubscribe", "<" + email.unsubscribeUrl() + ">", "List-Unsubscribe-Post", "List-Unsubscribe=One-Click"));
    }
}
