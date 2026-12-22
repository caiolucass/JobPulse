package br.com.radar.identity.web;

import br.com.radar.identity.application.AccountService;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.infrastructure.AuthenticatedUser;
import br.com.radar.shared.web.ApiException;
import java.util.List;
import java.util.Optional;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Único lugar que transforma uma sessão em conta: nenhum controller recebe um id vindo do navegador. */
@Configuration
class CurrentUserResolver implements HandlerMethodArgumentResolver, WebMvcConfigurer {

    private final AccountService accounts;

    CurrentUserResolver(AccountService accounts) {
        this.accounts = accounts;
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(this);
    }

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.hasParameterAnnotation(CurrentUser.class) && parameter.getParameterType() == User.class;
    }

    @Override
    public User resolveArgument(MethodParameter parameter, ModelAndViewContainer container, NativeWebRequest request, WebDataBinderFactory binder) {
        return authenticated()
                .flatMap(session -> accounts.findActive(session.accountId(), session.signedInAt()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "sign_in_required"));
    }

    private static Optional<AuthenticatedUser> authenticated() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser user ? Optional.of(user) : Optional.empty();
    }
}
