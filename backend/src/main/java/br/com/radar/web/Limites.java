package br.com.radar.web;

import java.time.Duration;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Contadores e travas no Redis: valem para todas as instâncias do servidor. */
@Component
public class Limites {
    private final StringRedisTemplate redis;

    Limites(StringRedisTemplate redis) {
        this.redis = redis;
    }

    public void usar(String nome, int maximo, Duration janela) {
        String chave = "radar:limite:" + nome;
        // Cria já com validade: se o processo cair no meio, o contador não fica para sempre.
        redis.opsForValue().setIfAbsent(chave, "0", janela);
        Long n = redis.opsForValue().increment(chave);
        if (n != null && n > maximo) throw new Erro(HttpStatus.TOO_MANY_REQUESTS, "limite");
    }

    public boolean travar(String nome, Duration dura) {
        return Boolean.TRUE.equals(redis.opsForValue().setIfAbsent("radar:trava:" + nome, "1", dura));
    }

    public void soltar(String nome) {
        redis.delete("radar:trava:" + nome);
    }
}
