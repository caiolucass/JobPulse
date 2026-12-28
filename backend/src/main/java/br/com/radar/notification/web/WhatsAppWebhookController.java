package br.com.radar.notification.web;

import br.com.radar.notification.application.WhatsAppService;
import br.com.radar.notification.infrastructure.WhatsAppProperties;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.text.Normalizer;
import java.util.HexFormat;
import java.util.Set;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Retorno da plataforma: a pessoa pode revogar respondendo PARAR no próprio
 * WhatsApp, e esse opt-out vale na hora. Só entra pedido com a assinatura do
 * provedor conferida; o resto é recusado sem detalhe. Nada do conteúdo é
 * guardado ou registrado em log.
 */
@RestController
@RequestMapping("/api/notifications/whatsapp/webhook")
class WhatsAppWebhookController {

    private static final Set<String> OPT_OUT_WORDS = Set.of(
            "parar", "pare", "sair", "cancelar", "cancela", "stop", "unsubscribe");

    private final WhatsAppService whatsapp;
    private final WhatsAppProperties properties;
    private final JsonMapper json;

    WhatsAppWebhookController(WhatsAppService whatsapp, WhatsAppProperties properties, JsonMapper json) {
        this.whatsapp = whatsapp;
        this.properties = properties;
        this.json = json;
    }

    /** Conferência de endereço que a plataforma faz ao ligar o retorno. */
    @GetMapping(produces = MediaType.TEXT_PLAIN_VALUE)
    ResponseEntity<String> verify(
            @RequestParam(name = "hub.mode", required = false) String mode,
            @RequestParam(name = "hub.verify_token", required = false) String token,
            @RequestParam(name = "hub.challenge", required = false) String challenge) {
        boolean ok = properties.canReceiveWebhook() && "subscribe".equals(mode) && token != null
                && MessageDigest.isEqual(
                        properties.webhookVerifyToken().strip().getBytes(StandardCharsets.UTF_8),
                        token.getBytes(StandardCharsets.UTF_8));
        // Só devolve desafio no formato que a plataforma usa; nada de refletir texto livre.
        return ok && challenge != null && challenge.matches("[A-Za-z0-9_-]{1,200}")
                ? ResponseEntity.ok(challenge)
                : ResponseEntity.status(HttpStatus.FORBIDDEN).body("");
    }

    @PostMapping
    ResponseEntity<Void> receive(
            @RequestHeader(name = "x-hub-signature-256", required = false) String signature,
            @RequestBody byte[] body) {
        if (!properties.canReceiveWebhook() || !validSignature(signature, body)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        try {
            JsonNode root = json.readTree(body);
            for (JsonNode entry : root.path("entry")) {
                for (JsonNode change : entry.path("changes")) {
                    String numberId = change.path("value").path("metadata").path("phone_number_id").asString("");
                    if (!numberId.isBlank() && !numberId.equals(properties.phoneNumberId().strip())) {
                        continue;
                    }
                    for (JsonNode message : change.path("value").path("messages")) {
                        String from = message.path("from").asString("");
                        String text = message.path("text").path("body").asString("");
                        if (!from.isBlank() && isOptOut(text)) {
                            whatsapp.revokeByPhone(from);
                        }
                    }
                }
            }
        } catch (RuntimeException e) {
            // Corpo estranho não vira erro para a plataforma repetir sem parar.
        }
        return ResponseEntity.ok().build();
    }

    private boolean validSignature(String signature, byte[] body) {
        if (signature == null || !signature.startsWith("sha256=")) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(properties.appSecret().strip().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = "sha256=" + HexFormat.of().formatHex(mac.doFinal(body));
            return MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8), signature.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            return false;
        }
    }

    private static boolean isOptOut(String text) {
        String normalized = Normalizer.normalize(text.strip().toLowerCase(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replaceAll("[^a-z ]", " ")
                .replaceAll("\\s+", " ")
                .strip();
        if (normalized.contains("nao quero")) {
            return true;
        }
        for (String word : normalized.split(" ")) {
            if (OPT_OUT_WORDS.contains(word)) {
                return true;
            }
        }
        return false;
    }
}
