package br.com.radar.identity.infrastructure;

import br.com.radar.shared.config.AppProperties;
import br.com.radar.shared.security.EncryptedRedisSerializer;
import br.com.radar.shared.security.Encryptor;
import java.time.Duration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.serializer.RedisSerializer;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;

/** Sessões no Redis: reiniciar, atualizar ou ter várias instâncias do servidor não derruba ninguém. */
@Configuration
class SessionConfig {

    @Bean
    CookieSerializer sessionCookie(AppProperties properties) {
        var cookie = new DefaultCookieSerializer();
        // __Host-: só https, só este domínio, caminho /.
        cookie.setCookieName(properties.isHttps() ? "__Host-radar" : "radar");
        cookie.setUseSecureCookie(properties.isHttps());
        cookie.setUseHttpOnlyCookie(true);
        cookie.setSameSite("Lax");
        cookie.setCookiePath("/");
        cookie.setCookieMaxAge((int) Duration.ofDays(30).toSeconds());
        return cookie;
    }

    /** O nome do bean é o que o Spring Session procura. */
    @Bean
    RedisSerializer<Object> springSessionDefaultRedisSerializer(Encryptor encryptor) {
        return new EncryptedRedisSerializer(encryptor, "session");
    }
}
