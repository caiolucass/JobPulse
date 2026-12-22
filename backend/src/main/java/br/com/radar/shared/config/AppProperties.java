package br.com.radar.shared.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Configuração comum. Cada contexto tem as próprias propriedades. */
@ConfigurationProperties("radar.app")
public record AppProperties(String url, String dataKey, int requestsPerAddress) {

    public AppProperties {
        url = url.strip().replaceAll("/+$", "");
    }

    public boolean isHttps() {
        return url.startsWith("https://");
    }
}
