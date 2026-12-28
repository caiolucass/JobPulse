package br.com.radar.identity.web;

import br.com.radar.identity.application.AccountService;
import br.com.radar.identity.application.PersonalAccountService;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.infrastructure.AuthenticatedUser;
import br.com.radar.identity.infrastructure.DeviceName;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Conta pessoal: cadastrar, confirmar código, entrar e recuperar senha. A sessão é a mesma dos provedores. */
@RestController
class PersonalAuthController {

    record RegisterRequest(String name, String email, String password, String website) {}

    record VerifyRequest(String email, String code, String password) {}

    record LoginRequest(String email, String password) {}

    record ResetRequest(String email, String website) {}

    record ResendRequest(String email, String purpose) {}

    record ResetConfirmRequest(String email, String code, String password) {}

    private final PersonalAccountService personal;
    private final AccountService accounts;

    PersonalAuthController(PersonalAccountService personal, AccountService accounts) {
        this.personal = personal;
        this.accounts = accounts;
    }

    @PostMapping("/api/auth/register")
    @ResponseStatus(HttpStatus.ACCEPTED)
    Map<String, String> register(@RequestBody RegisterRequest request) {
        personal.register(request.name(), request.email(), request.password(), request.website());
        return Map.of("status", "code_sent");
    }

    @PostMapping("/api/auth/verify")
    Map<String, String> verify(@RequestBody VerifyRequest request, HttpServletRequest http, HttpServletResponse response) {
        return startSession(personal.verify(request.email(), request.code(), request.password()), http, response);
    }

    @PostMapping("/api/auth/login")
    Map<String, String> login(@RequestBody LoginRequest request, HttpServletRequest http, HttpServletResponse response) {
        return startSession(personal.login(request.email(), request.password()), http, response);
    }

    @PostMapping("/api/auth/resend")
    @ResponseStatus(HttpStatus.ACCEPTED)
    Map<String, String> resend(@RequestBody ResendRequest request) {
        personal.resend(request.email(), request.purpose());
        return Map.of("status", "code_sent");
    }

    @PostMapping("/api/auth/reset")
    @ResponseStatus(HttpStatus.ACCEPTED)
    Map<String, String> reset(@RequestBody ResetRequest request) {
        personal.requestReset(request.email(), request.website());
        return Map.of("status", "code_sent");
    }

    @PostMapping("/api/auth/reset/confirm")
    Map<String, String> resetConfirm(@RequestBody ResetConfirmRequest request, HttpServletRequest http,
            HttpServletResponse response) {
        return startSession(personal.reset(request.email(), request.code(), request.password()), http, response);
    }

    private Map<String, String> startSession(User user, HttpServletRequest request, HttpServletResponse response) {
        var principal = new AuthenticatedUser(user.id(), user.email(), personal.displayName(user.email()));
        var authentication = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        // Troca o id da sessão ao entrar: sessão fixada antes do login não vale depois.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        new HttpSessionSecurityContextRepository().saveContext(context, request, response);
        accounts.recordSignIn(user.id(), PersonalAccountService.PROVIDER,
                DeviceName.from(request.getHeader("user-agent")));
        return Map.of("status", "signed_in");
    }
}
