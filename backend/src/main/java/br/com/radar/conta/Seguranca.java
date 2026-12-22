package br.com.radar.conta;

import br.com.radar.RadarProps;
import br.com.radar.RadarProps.Provedor;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.IdTokenClaimNames;
import org.springframework.security.oauth2.core.oidc.endpoint.OidcParameterNames;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

@Configuration
class Seguranca {
    private final RadarProps props;

    Seguranca(RadarProps props) {
        this.props = props;
    }

    @Bean
    SecurityFilterChain filtros(HttpSecurity http, ClientRegistrationRepository provedores, Usuarios usuarios) throws Exception {
        return http
            .authorizeHttpRequests(a -> a
                .requestMatchers("/api/eu", "/api/cancelar", "/api/cron", "/api/entrar/**", "/api/volta/**", "/error").permitAll()
                .anyRequest().authenticated())
            // O token vai num cookie que só este site lê, e volta num cabeçalho. O link do e-mail tem o próprio segredo.
            .csrf(c -> c.spa().ignoringRequestMatchers("/api/cancelar"))
            .requestCache(c -> c.disable())
            .exceptionHandling(e -> e
                .authenticationEntryPoint((q, r, x) -> json(r, 401, "{\"erro\":\"entre\"}"))
                .accessDeniedHandler((q, r, x) -> json(r, 403, "{\"erro\":\"origem\"}")))
            .oauth2Login(o -> o
                .loginPage("/")
                .authorizationEndpoint(p -> p.authorizationRequestResolver(pedidos(provedores)))
                .redirectionEndpoint(p -> p.baseUri("/api/volta/*"))
                .authorizedClientRepository(new SemGuardar())
                .userInfoEndpoint(p -> p.oidcUserService(quemEntrou(usuarios)))
                .successHandler((q, r, x) -> {
                    var u = (UsuarioLogado) x.getPrincipal();
                    usuarios.registrarAcesso(u.id(), ((OAuth2AuthenticationToken) x).getAuthorizedClientRegistrationId(), Aparelho.nome(q.getHeader("user-agent")));
                    r.sendRedirect(props.appUrl() + "/#conta-ok");
                })
                .failureHandler((q, r, x) -> r.sendRedirect(props.appUrl() + "/#conta-" + motivo(x))))
            .logout(l -> l.logoutUrl("/api/sair").logoutSuccessHandler((q, r, x) -> json(r, 200, "{\"ok\":true}")))
            .headers(h -> h
                .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; form-action 'self'; frame-ancestors 'none'"))
                .referrerPolicy(p -> p.policy(ReferrerPolicy.NO_REFERRER)))
            .build();
    }

    @Bean
    ClientRegistrationRepository provedores() {
        Map<String, ClientRegistration> m = new HashMap<>();
        props.provedores().forEach((nome, p) -> { if (p.pronto()) m.put(nome, registro(nome, p)); });
        return m::get;
    }

    private ClientRegistration registro(String nome, Provedor p) {
        ClientRegistration.Builder b = ClientRegistration.withRegistrationId(nome)
            .clientId(p.id().strip()).clientSecret(p.segredo().strip())
            .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_POST)
            .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
            // Endereço fixo, da configuração: o cabeçalho Host não decide para onde o código volta.
            .redirectUri(props.appUrl() + "/api/volta/" + nome)
            .scope("openid", "profile", "email")
            .authorizationUri(p.autorizar()).tokenUri(p.token()).jwkSetUri(p.jwks()).userInfoUri(p.perfil())
            .userNameAttributeName(IdTokenClaimNames.SUB);
        if (RadarProps.tem(p.emissor())) b.issuerUri(p.emissor());
        return b.build();
    }

    private OAuth2AuthorizationRequestResolver pedidos(ClientRegistrationRepository provedores) {
        var padrao = new DefaultOAuth2AuthorizationRequestResolver(provedores, "/api/entrar");
        padrao.setAuthorizationRequestCustomizer(b -> {
            String[] nome = new String[1];
            b.attributes(a -> nome[0] = (String) a.get("registration_id"));
            if (props.provedores().get(nome[0]).nonce()) {
                OAuth2AuthorizationRequestCustomizers.withPkce().accept(b);
                b.additionalParameters(x -> x.put("prompt", "select_account"));
            } else {
                b.attributes(a -> a.remove(OidcParameterNames.NONCE));
                b.additionalParameters(x -> x.remove(OidcParameterNames.NONCE));
            }
        });
        return padrao;
    }

    private OAuth2UserService<OidcUserRequest, OidcUser> quemEntrou(Usuarios usuarios) {
        var oidc = new OidcUserService();
        return pedido -> {
            OidcUser u = oidc.loadUser(pedido);
            String email = u.getEmail() == null ? "" : u.getEmail().strip().toLowerCase(java.util.Locale.ROOT);
            if (email.isEmpty() || !"true".equals(String.valueOf(u.getClaims().get("email_verified")))) throw recusa("sem-email");
            if (!props.permitido(email)) throw recusa("sem-permissao");
            String nome = u.getFullName() == null ? "" : u.getFullName();
            nome = nome.length() > 80 ? nome.substring(0, 80) : nome;
            return new UsuarioLogado(u, usuarios.entrar(email, nome), email, nome);
        };
    }

    private static OAuth2AuthenticationException recusa(String codigo) {
        return new OAuth2AuthenticationException(new OAuth2Error(codigo));
    }

    /** Só códigos conhecidos vão para o endereço; o resto vira "falhou". */
    private static String motivo(Exception x) {
        String c = x instanceof OAuth2AuthenticationException o ? o.getError().getErrorCode() : "";
        return switch (c) {
            case "sem-email", "sem-permissao" -> c;
            case "access_denied", "user_cancelled_login", "user_cancelled_authorize" -> "cancelada";
            case "authorization_request_not_found", "invalid_state_parameter" -> "expirou";
            default -> "falhou";
        };
    }

    static void json(HttpServletResponse r, int status, String corpo) throws IOException {
        r.setStatus(status);
        r.setContentType(MediaType.APPLICATION_JSON_VALUE);
        r.getWriter().write(corpo);
    }

    /** O token do Google ou do LinkedIn só serve para saber quem é. Depois disso, não é guardado. */
    private static final class SemGuardar implements OAuth2AuthorizedClientRepository {
        @Override
        public <T extends OAuth2AuthorizedClient> T loadAuthorizedClient(String id, Authentication quem, HttpServletRequest q) {
            return null;
        }

        @Override
        public void saveAuthorizedClient(OAuth2AuthorizedClient c, Authentication quem, HttpServletRequest q, HttpServletResponse r) {
            // de propósito
        }

        @Override
        public void removeAuthorizedClient(String id, Authentication quem, HttpServletRequest q, HttpServletResponse r) {
            // nada guardado
        }
    }
}
