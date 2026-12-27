package br.com.radar.notification.infrastructure;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuração do provedor oficial, toda vinda do ambiente. Sem ela, o canal
 * fica desligado e a tela diz só que o envio não está disponível agora.
 */
@ConfigurationProperties("radar.whatsapp")
public record WhatsAppProperties(
        String accessToken,
        String phoneNumberId,
        String graphVersion,
        String language,
        String verificationTemplate,
        String matchesTemplate,
        String summaryTemplate,
        String webhookVerifyToken,
        String appSecret) {

    /** Só liga com envio e retorno do opt-out configurados: prometer PARAR sem webhook seria promessa vazia. */
    public boolean canSend() {
        return hasText(accessToken) && digits(phoneNumberId) && templateName(verificationTemplate)
                && templateName(matchesTemplate) && templateName(summaryTemplate)
                && version().matches("v\\d+\\.\\d+") && canReceiveWebhook();
    }

    private static boolean digits(String value) {
        return hasText(value) && value.strip().matches("\\d+");
    }

    private static boolean templateName(String value) {
        return hasText(value) && value.strip().matches("[a-z0-9_]+");
    }

    public boolean canReceiveWebhook() {
        return hasText(webhookVerifyToken) && hasText(appSecret);
    }

    String version() {
        return hasText(graphVersion) ? graphVersion.strip() : "v23.0";
    }

    String templateLanguage() {
        return hasText(language) ? language.strip() : "pt_BR";
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
