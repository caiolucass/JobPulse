package br.com.radar.shared.cache;

import java.time.Duration;
import java.util.Optional;

/** Cache comum a todas as instâncias. O banco continua sendo a fonte da verdade. */
public interface CacheStore {

    /** Vazio também quando o cache está fora do ar: quem chama busca na fonte. */
    <T> Optional<T> find(String key, Class<T> type);

    /** Cache-aside: guarda o que veio da fonte, sem passar por cima de uma gravação mais nova. Se falhar, segue sem cache. */
    void fill(String key, Object value, Duration timeToLive);

    /** Write-through: quem grava na fonte grava aqui junto. Se falhar, lança, para a gravação ser desfeita. */
    void put(String key, Object value, Duration timeToLive);
}
