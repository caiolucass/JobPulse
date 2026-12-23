package br.com.radar.shared.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Configuração comum. Cada contexto tem as próprias propriedades. */
@ConfigurationProperties("radar.app")
public record AppProperties(String url, String dataKey, List<String> allowedOrigins, int requestsPerAddress, boolean trustProxyHeaders) {

    public AppProperties {
        url = url.strip().replaceAll("/+$", "");
        allowedOrigins = allowedOrigins == null ? List.of() : allowedOrigins.stream().map(String::strip).filter(origin -> !origin.isEmpty()).toList();
    }

    public boolean isHttps() {
        return url.startsWith("https://");
    }
}
