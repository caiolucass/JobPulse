package br.com.radar.notification.web;

import br.com.radar.notification.application.SubscriptionService;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** O link do e-mail abre uma página com botão: antivírus que visitam links não cancelam sem querer. */
@RestController
@RequestMapping("/api/unsubscribe")
class UnsubscribeController {

    private static final MediaType HTML = MediaType.parseMediaType("text/html;charset=UTF-8");

    private final SubscriptionService subscriptions;

    UnsubscribeController(SubscriptionService subscriptions) {
        this.subscriptions = subscriptions;
    }

    @GetMapping
    ResponseEntity<String> confirm(@RequestParam(defaultValue = "") String token) {
        return parse(token).filter(subscriptions::isValidToken)
                .map(valid -> page("Parar de receber e-mails?", "<form method=\"post\" action=\"/api/unsubscribe?token=" + valid + "\"><button>Parar de receber</button></form>"))
                .orElseGet(() -> page("Link vencido", "<p>Abra o app e desligue os avisos na aba Notificações.</p>"));
    }

    @PostMapping
    ResponseEntity<String> unsubscribe(@RequestParam(defaultValue = "") String token) {
        parse(token).ifPresent(subscriptions::unsubscribe);
        return page("Pronto", "<p>Você não vai mais receber e-mails do JobPulse.</p>");
    }

    private static Optional<UUID> parse(String token) {
        try {
            return Optional.of(UUID.fromString(token));
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    private static ResponseEntity<String> page(String title, String body) {
        String html = """
                <!DOCTYPE html>
                <html lang="pt-BR">
                <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>%1$s</title></head>
                <body><main><h1>%1$s</h1>%2$s</main></body>
                </html>
                """.formatted(title, body);
        return ResponseEntity.ok().contentType(HTML).body(html);
    }
}
