package br.com.radar.shared.web;

import java.util.function.BooleanSupplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.core.RedisCallback;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Diz se o servidor consegue atender. Não revela versão, endereço nem mensagem de erro. */
@RestController
class HealthController {

    record Health(boolean database, boolean redis) {

        boolean isUp() {
            return database && redis;
        }
    }

    private static final Logger log = LoggerFactory.getLogger(HealthController.class);

    private final JdbcClient jdbc;
    private final StringRedisTemplate redis;

    HealthController(JdbcClient jdbc, StringRedisTemplate redis) {
        this.jdbc = jdbc;
        this.redis = redis;
    }

    @GetMapping("/api/health")
    ResponseEntity<Health> health() {
        var health = new Health(
                check("PostgreSQL", () -> jdbc.sql("select 1").query(Integer.class).single() == 1),
                check("Redis", () -> "PONG".equalsIgnoreCase(redis.execute((RedisCallback<String>) RedisConnection::ping))));
        return ResponseEntity.status(health.isUp() ? 200 : 503).body(health);
    }

    private static boolean check(String dependency, BooleanSupplier probe) {
        try {
            return probe.getAsBoolean();
        } catch (RuntimeException e) {
            log.error("{} não respondeu: {}", dependency, e.getClass().getName());
            return false;
        }
    }
}
