package br.com.radar.conta;

import br.com.radar.RadarProps;
import br.com.radar.web.Cofre;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.serializer.JdkSerializationRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext.SerializationPair;
import org.springframework.data.redis.serializer.RedisSerializer;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;

/** Sessões e cache no Redis, cifrados. Reiniciar, atualizar ou ter várias instâncias do servidor não derruba ninguém. */
@Configuration
class Sessoes {
    private static final Logger log = LoggerFactory.getLogger(Sessoes.class);

    @Bean
    CookieSerializer cookieDaSessao(RadarProps props) {
        var c = new DefaultCookieSerializer();
        // __Host-: só https, só este domínio, caminho /.
        c.setCookieName(props.seguro() ? "__Host-radar" : "radar");
        c.setUseSecureCookie(props.seguro());
        c.setUseHttpOnlyCookie(true);
        c.setSameSite("Lax");
        c.setCookiePath("/");
        c.setCookieMaxAge((int) Duration.ofDays(30).toSeconds());
        return c;
    }

    @Bean
    RedisSerializer<Object> springSessionDefaultRedisSerializer(Cofre cofre) {
        return new Cifrado(cofre, "sessao");
    }

    @Bean
    RedisCacheConfiguration cacheNoRedis(Cofre cofre) {
        return RedisCacheConfiguration.defaultCacheConfig().entryTtl(Duration.ofMinutes(30)).prefixCacheNameWith("radar:cache:").disableCachingNullValues()
            .serializeValuesWith(SerializationPair.fromSerializer(new Cifrado(cofre, "cache")));
    }

    /** O GCM recusa bytes alterados antes de o Java tentar ler: quem escrever no Redis não consegue executar nada aqui. */
    private static final class Cifrado implements RedisSerializer<Object> {
        private final JdkSerializationRedisSerializer java = new JdkSerializationRedisSerializer(Sessoes.class.getClassLoader());
        private final Cofre cofre;
        private final String lugar;

        Cifrado(Cofre cofre, String lugar) {
            this.cofre = cofre;
            this.lugar = lugar;
        }

        @Override
        public byte[] serialize(Object v) {
            return v == null ? new byte[0] : cofre.fechar(java.serialize(v), lugar);
        }

        @Override
        public Object deserialize(byte[] b) {
            if (b == null || b.length == 0) return null;
            try {
                return java.deserialize(cofre.abrir(b, lugar));
            } catch (RuntimeException e) {
                // Versão antiga, chave trocada ou dado mexido: a pessoa entra de novo, em vez de ver erro.
                log.warn("item do Redis descartado ({})", lugar);
                return null;
            }
        }
    }
}
