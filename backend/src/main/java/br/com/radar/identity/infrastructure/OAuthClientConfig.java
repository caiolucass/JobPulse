package br.com.radar.identity.infrastructure;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.AllowedEmailRepository;
import br.com.radar.identity.infrastructure.IdentityProperties.Provider;
import br.com.radar.shared.config.AppProperties;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.oidc.IdTokenClaimNames;
import org.springframework.security.oauth2.core.oidc.endpoint.OidcParameterNames;
import org.springframework.util.StringUtils;

@Configuration
class OAuthClientConfig {

    static final String LOGIN_PATH = "/api/login";
    static final String CALLBACK_PATH = "/api/callback";

    private final IdentityProperties identity;
    private final AppProperties app;

    OAuthClientConfig(IdentityProperties identity, AppProperties app) {
        this.identity = identity;
        this.app = app;
    }

    @Bean
    AccessPolicy accessPolicy(AllowedEmailRepository stored) {
        return new AccessPolicy(identity.allowedEmails(), stored);
    }

    @Bean
    ClientRegistrationRepository clientRegistrations() {
        Map<String, ClientRegistration> registrations = new HashMap<>();
        identity.providers().forEach((name, provider) -> {
            if (provider.isConfigured()) {
                registrations.put(name, register(name, provider));
            }
        });
        return registrations::get;
    }

    @Bean
    OAuth2AuthorizationRequestResolver authorizationRequests(ClientRegistrationRepository registrations) {
        var resolver = new DefaultOAuth2AuthorizationRequestResolver(registrations, LOGIN_PATH);
        resolver.setAuthorizationRequestCustomizer(this::customize);
        return resolver;
    }

    private ClientRegistration register(String name, Provider provider) {
        boolean github = "github".equals(name);
        var builder = ClientRegistration.withRegistrationId(name)
                .clientId(provider.clientId().strip())
                .clientSecret(provider.clientSecret().strip())
                .clientAuthenticationMethod(github
                        ? ClientAuthenticationMethod.CLIENT_SECRET_BASIC
                        : ClientAuthenticationMethod.CLIENT_SECRET_POST)
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                // Endereço fixo, da configuração: o cabeçalho Host não decide para onde o código volta.
                .redirectUri(app.url() + CALLBACK_PATH + "/" + name)
                // GitHub não é OIDC: escopos mínimos e o e-mail verificado vem de /user/emails.
                .scope(github ? new String[] {"user:email"} : new String[] {"openid", "profile", "email"})
                .authorizationUri(provider.authorizationUri())
                .tokenUri(provider.tokenUri())
                .userInfoUri(provider.userInfoUri())
                .userNameAttributeName(github ? "id" : IdTokenClaimNames.SUB);
        if (!github) {
            builder.jwkSetUri(provider.jwkSetUri());
        }
        if (StringUtils.hasText(provider.issuer())) {
            builder.issuerUri(provider.issuer());
        }
        return builder.build();
    }

    private void customize(OAuth2AuthorizationRequest.Builder request) {
        var registrationId = new AtomicReference<String>();
        request.attributes(attributes -> registrationId.set((String) attributes.get("registration_id")));
        if ("github".equals(registrationId.get())) {
            OAuth2AuthorizationRequestCustomizers.withPkce().accept(request);
        } else if (identity.providers().get(registrationId.get()).nonce()) {
            OAuth2AuthorizationRequestCustomizers.withPkce().accept(request);
            request.additionalParameters(parameters -> parameters.put("prompt", "select_account"));
        } else {
            // O LinkedIn não devolve o nonce no ID token; o state continua valendo.
            request.attributes(attributes -> attributes.remove(OidcParameterNames.NONCE));
            request.additionalParameters(parameters -> parameters.remove(OidcParameterNames.NONCE));
        }
    }
}
