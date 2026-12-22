package br.com.radar.shared.config;

import br.com.radar.shared.security.EncryptedRedisSerializer;
import br.com.radar.shared.security.Encryptor;
import java.time.Duration;
import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.cache.interceptor.LoggingCacheErrorHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.serializer.RedisSerializationContext.SerializationPair;

@Configuration
class CacheConfig implements CachingConfigurer {

    /** Sem o cache, o app busca direto na fonte: mais lento, mas no ar. */
    @Override
    public CacheErrorHandler errorHandler() {
        return new LoggingCacheErrorHandler();
    }

    @Bean
    RedisCacheConfiguration redisCacheConfiguration(Encryptor encryptor) {
        return RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(30))
                .prefixCacheNameWith("radar:cache:")
                .disableCachingNullValues()
                .serializeValuesWith(SerializationPair.fromSerializer(new EncryptedRedisSerializer(encryptor, "cache")));
    }
}
