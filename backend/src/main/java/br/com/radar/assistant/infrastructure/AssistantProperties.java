package br.com.radar.assistant.infrastructure;

import java.net.URI;
import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.StringUtils;

@ConfigurationProperties("radar.assistant")
record AssistantProperties(String url, String model, String apiKey) {

    private static final Set<String> LOCAL_HOSTS = Set.of("localhost", "127.0.0.1");

    /** A chave vai junto do pedido: só https, ou http no próprio computador. */
    boolean isConfigured() {
        if (!StringUtils.hasText(url) || !StringUtils.hasText(model)) {
            return false;
        }
        URI uri = URI.create(url.strip());
        return "https".equals(uri.getScheme()) || ("http".equals(uri.getScheme()) && LOCAL_HOSTS.contains(uri.getHost()));
    }

    URI baseUri() {
        return URI.create(url.strip().replaceAll("/+$", ""));
    }

    String trimmedKey() {
        return apiKey == null ? "" : apiKey.strip();
    }
}
