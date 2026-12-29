package br.com.radar.identity.infrastructure;

import br.com.radar.identity.application.AccountService;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

/** Aceita qualquer e-mail confirmado pelo provedor (spec 038); sem confirmação, recusa genérica. */
@Component
class VerifiedOidcUserService implements OAuth2UserService<OidcUserRequest, OidcUser> {

    static final String EMAIL_NOT_VERIFIED = "email-not-verified";
    private static final int MAX_NAME = 80;

    private final OidcUserService delegate = new OidcUserService();
    private final AccountService accounts;

    VerifiedOidcUserService(AccountService accounts) {
        this.accounts = accounts;
    }

    @Override
    public OidcUser loadUser(OidcUserRequest request) {
        OidcUser source = delegate.loadUser(request);
        if (source.getEmail() == null || !hasVerifiedEmail(source)) {
            throw refused(EMAIL_NOT_VERIFIED);
        }
        String name = displayName(source);
        var user = accounts.signIn(source.getEmail(), name);
        return new AuthenticatedUser(source, user.id(), name);
    }

    /** O LinkedIn pode mandar o valor como texto. */
    private static boolean hasVerifiedEmail(OidcUser user) {
        return "true".equals(String.valueOf(user.getClaims().get("email_verified")));
    }

    private static String displayName(OidcUser user) {
        String name = user.getFullName() == null ? "" : user.getFullName();
        return name.length() > MAX_NAME ? name.substring(0, MAX_NAME) : name;
    }

    private static OAuth2AuthenticationException refused(String code) {
        return new OAuth2AuthenticationException(new OAuth2Error(code));
    }
}
