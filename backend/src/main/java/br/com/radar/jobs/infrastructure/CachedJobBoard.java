package br.com.radar.jobs.infrastructure;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.shared.cache.CacheStore;
import br.com.radar.shared.security.LockManager;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Cache-aside da busca de vagas, com cópia de reserva.
 *
 * <p>Até {@code freshFor}, responde do cache. Depois, só uma instância por vez renova; as outras usam a cópia antiga.
 * Se a fonte estiver fora do ar, a cópia antiga também serve.
 */
class CachedJobBoard implements JobBoard {

    private static final Logger log = LoggerFactory.getLogger(CachedJobBoard.class);
    private static final Duration KEPT_FOR = Duration.ofHours(24);
    private static final Duration LOCK = Duration.ofSeconds(90);

    record CachedSearch(Instant loadedAt, List<Job> jobs) {}

    private final String name;
    private final JobBoard source;
    private final Duration freshFor;
    private final CacheStore cache;
    private final LockManager locks;
    private final Clock clock;

    /** @param freshFor por quanto tempo não vale a pena perguntar de novo a este portal */
    CachedJobBoard(String name, JobBoard source, Duration freshFor, CacheStore cache, LockManager locks, Clock clock) {
        this.name = name;
        this.source = source;
        this.freshFor = freshFor;
        this.cache = cache;
        this.locks = locks;
        this.clock = clock;
    }

    @Override
    public boolean searchesDescriptions() {
        return source.searchesDescriptions();
    }

    @Override
    public boolean willSearch(String title) {
        return source.willSearch(title);
    }

    @Override
    public List<Job> search(String title) {
        String key = keyOf(title);
        Optional<CachedSearch> cached = cache.find(key, CachedSearch.class);
        if (cached.isEmpty()) {
            return load(title, key);
        }
        List<Job> known = cached.get().jobs();
        boolean isFresh = cached.get().loadedAt().plus(freshFor).isAfter(clock.instant());
        return isFresh || !locks.acquire(key, LOCK) ? known : refresh(title, key, known);
    }

    private List<Job> refresh(String title, String key, List<Job> known) {
        try {
            return load(title, key);
        } catch (JobBoardUnavailableException e) {
            log.warn("Usando a última busca guardada: {}", e.getMessage());
            return known;
        } finally {
            locks.release(key);
        }
    }

    private List<Job> load(String title, String key) {
        List<Job> jobs = source.search(title);
        try {
            cache.put(key, new CachedSearch(clock.instant(), jobs), KEPT_FOR);
        } catch (RuntimeException e) {
            log.warn("Busca não guardada: {}", e.getClass().getName());
        }
        return jobs;
    }

    private String keyOf(String title) {
        String normalized = title.strip().toLowerCase(Locale.ROOT);
        return "jobs:" + name + ":" + UUID.nameUUIDFromBytes(normalized.getBytes(StandardCharsets.UTF_8));
    }
}
