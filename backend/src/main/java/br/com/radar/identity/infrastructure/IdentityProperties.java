package br.com.radar.identity.infrastructure;

import java.util.List;
import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.StringUtils;

@ConfigurationProperties("radar.identity")
public record IdentityProperties(List<String> allowedEmails, Map<String, Provider> providers) {

    public IdentityProperties {
        allowedEmails = allowedEmails == null ? List.of() : List.copyOf(allowedEmails);
        providers = providers == null ? Map.of() : Map.copyOf(providers);
    }

    public record Provider(String clientId, String clientSecret, String authorizationUri, String tokenUri, String jwkSetUri, String userInfoUri, String issuer, boolean nonce) {

        public boolean isConfigured() {
            return StringUtils.hasText(clientId) && StringUtils.hasText(clientSecret);
        }
    }

    public boolean isConfigured(String provider) {
        return providers.containsKey(provider) && providers.get(provider).isConfigured();
    }
}
