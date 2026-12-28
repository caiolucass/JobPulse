package br.com.radar.identity.infrastructure;

import br.com.radar.identity.application.AccountService;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.time.Duration;
import java.util.Map;
import tools.jackson.databind.JsonNode;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;

/**
 * Provedor OAuth2 sem OIDC (GitHub). O e-mail que vale é o primário verificado de {@code /user/emails}:
 * o e-mail público do perfil pode ser qualquer texto e não prova posse da caixa.
 */
@Component
class AllowedOAuth2UserService implements OAuth2UserService<OAuth2UserRequest, OAuth2User> {

    private static final URI EMAILS_URI = URI.create("https://api.github.com/user/emails");
    private static final int MAX_NAME = 80;

    private final DefaultOAuth2UserService delegate = new DefaultOAuth2UserService();
    private final AccountService accounts;
    private final JsonHttpClient http;

    AllowedOAuth2UserService(AccountService accounts, JsonHttpClient http) {
        this.accounts = accounts;
        this.http = http;
    }

    @Override
    public OAuth2User loadUser(OAuth2UserRequest request) {
        if (!"github".equals(request.getClientRegistration().getRegistrationId())) {
            throw refused(AllowedOidcUserService.NOT_ALLOWED);
        }
        OAuth2User source = delegate.loadUser(request);
        String email = verifiedPrimaryEmail(request.getAccessToken().getTokenValue());
        if (email == null) {
            throw refused(AllowedOidcUserService.EMAIL_NOT_VERIFIED);
        }
        String name = displayName(source);
        return accounts.signIn(email, name)
                .map(user -> new AuthenticatedUser(user.id(), user.email(), name))
                .orElseThrow(() -> refused(AllowedOidcUserService.NOT_ALLOWED));
    }

    private String verifiedPrimaryEmail(String accessToken) {
        var response = http.get(EMAILS_URI, Duration.ofSeconds(10), Map.of(
                "authorization", "Bearer " + accessToken,
                "accept", "application/vnd.github+json",
                "x-github-api-version", "2022-11-28"));
        return verifiedPrimaryEmail(response.isSuccess() ? response.body() : null);
    }

    static String verifiedPrimaryEmail(JsonNode body) {
        if (body == null || !body.isArray()) {
            return null;
        }
        for (var entry : body) {
            if (entry.path("primary").asBoolean(false) && entry.path("verified").asBoolean(false)) {
                String email = entry.path("email").asText("");
                return email.isBlank() ? null : email;
            }
        }
        return null;
    }

    private static String displayName(OAuth2User user) {
        Object name = user.getAttributes().get("name");
        String text = name == null ? String.valueOf(user.getAttributes().getOrDefault("login", "")) : String.valueOf(name);
        text = text.replaceAll("[\\p{Cc}\\p{Cf}]", " ").replaceAll("\\s+", " ").strip();
        return text.length() > MAX_NAME ? text.substring(0, MAX_NAME) : text;
    }

    private static OAuth2AuthenticationException refused(String code) {
        return new OAuth2AuthenticationException(new OAuth2Error(code));
    }
}
