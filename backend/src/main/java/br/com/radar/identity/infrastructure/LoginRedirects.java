package br.com.radar.identity.infrastructure;

import br.com.radar.identity.application.AccountService;
import br.com.radar.shared.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

/** Volta para o app depois do login, sempre para o endereço configurado. */
@Component
class LoginRedirects implements AuthenticationSuccessHandler, AuthenticationFailureHandler {

    private final AccountService accounts;
    private final String appUrl;

    LoginRedirects(AccountService accounts, AppProperties properties) {
        this.accounts = accounts;
        this.appUrl = properties.url();
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication) throws IOException {
        var user = (AuthenticatedUser) authentication.getPrincipal();
        String provider = ((OAuth2AuthenticationToken) authentication).getAuthorizedClientRegistrationId();
        accounts.recordSignIn(user.accountId(), provider, DeviceName.from(request.getHeader("user-agent")));
        redirect(response, "ok");
    }

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response, AuthenticationException exception) throws IOException {
        redirect(response, reason(exception));
    }

    private void redirect(HttpServletResponse response, String result) throws IOException {
        response.sendRedirect(appUrl + "/#login-" + result);
    }

    /** Só códigos conhecidos vão para o endereço; o resto vira "failed". */
    private static String reason(AuthenticationException exception) {
        String code = exception instanceof OAuth2AuthenticationException e ? e.getError().getErrorCode() : "";
        return switch (code) {
            case AllowedOidcUserService.EMAIL_NOT_VERIFIED, AllowedOidcUserService.NOT_ALLOWED -> code;
            case "access_denied", "user_cancelled_login", "user_cancelled_authorize" -> "cancelled";
            case "authorization_request_not_found", "invalid_state_parameter" -> "expired";
            default -> "failed";
        };
    }
}
