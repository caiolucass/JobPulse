package br.com.radar.shared.web;

import br.com.radar.shared.config.AppProperties;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/** Só o próprio site e as origens listadas em ALLOWED_ORIGINS. Nunca "*": as respostas dependem do login. */
@Configuration
class CorsConfig {

    @Bean
    CorsConfigurationSource corsConfigurationSource(AppProperties properties) {
        List<String> origins = new ArrayList<>(properties.allowedOrigins());
        origins.add(properties.url());
        if (origins.contains(CorsConfiguration.ALL)) {
            throw new IllegalStateException("ALLOWED_ORIGINS não aceita *: liste os endereços");
        }
        var policy = new CorsConfiguration();
        policy.setAllowedOrigins(origins);
        policy.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        policy.setAllowedHeaders(List.of("content-type", "x-xsrf-token"));
        policy.setAllowCredentials(true);
        policy.setMaxAge(Duration.ofHours(1));
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", policy);
        return source;
    }
}
