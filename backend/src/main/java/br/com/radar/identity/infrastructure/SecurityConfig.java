package br.com.radar.identity.infrastructure;

import br.com.radar.shared.web.ErrorBody;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

@Configuration
class SecurityConfig {

    private static final String[] PUBLIC_ROUTES = {"/api/me", "/api/health", "/api/unsubscribe", "/api/cron", "/api/notifications/whatsapp/webhook", OAuthClientConfig.LOGIN_PATH + "/**", OAuthClientConfig.CALLBACK_PATH + "/**", "/api/auth/**", "/error"};

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, OAuth2AuthorizationRequestResolver authorizationRequests, AllowedOidcUserService userService,
            AllowedOAuth2UserService oauth2UserService,
            DiscardingAuthorizedClientRepository authorizedClients, LoginRedirects redirects) throws Exception {
        return http
                .cors(Customizer.withDefaults())
                .authorizeHttpRequests(routes -> routes.requestMatchers(PUBLIC_ROUTES).permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/access-requests").permitAll().anyRequest().authenticated())
                // O token vai num cookie que só este site lê e volta num cabeçalho. O link do e-mail tem o próprio segredo.
                .csrf(csrf -> csrf.spa().ignoringRequestMatchers("/api/unsubscribe", "/api/notifications/whatsapp/webhook"))
                .requestCache(cache -> cache.disable())
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, e) -> ErrorBody.write(response, 401, "sign_in_required"))
                        .accessDeniedHandler((request, response, e) -> ErrorBody.write(response, 403, "forbidden")))
                .oauth2Login(login -> login
                        .loginPage("/")
                        .authorizationEndpoint(endpoint -> endpoint.authorizationRequestResolver(authorizationRequests))
                        .redirectionEndpoint(endpoint -> endpoint.baseUri(OAuthClientConfig.CALLBACK_PATH + "/*"))
                        .authorizedClientRepository(authorizedClients)
                        .userInfoEndpoint(endpoint -> endpoint.oidcUserService(userService).userService(oauth2UserService))
                        .successHandler(redirects)
                        .failureHandler(redirects))
                .logout(logout -> logout.logoutUrl("/api/logout").logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                .headers(headers -> headers
                        .contentSecurityPolicy(policy -> policy.policyDirectives("default-src 'none'; form-action 'self'; frame-ancestors 'none'"))
                        .referrerPolicy(policy -> policy.policy(ReferrerPolicy.NO_REFERRER)))
                .build();
    }
}
