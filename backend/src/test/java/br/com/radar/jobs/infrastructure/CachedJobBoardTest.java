package br.com.radar.jobs.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.shared.cache.CacheStore;
import br.com.radar.shared.security.LockManager;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class CachedJobBoardTest {

    private Instant now = Instant.parse("2026-12-22T12:00:00Z");
    private int searches;
    private boolean isSourceDown;
    private boolean isLockedElsewhere;

    private final CachedJobBoard board = new CachedJobBoard("teste", this::searchSource, Duration.ofMinutes(30), new MemoryCache(), new TestLocks(), new TestClock());

    @Test
    void searchesTheSourceOnlyWhenTheCopyIsOld() {
        assertThat(titles("Dev Java")).containsExactly("busca 1");
        assertThat(titles(" dev java ")).containsExactly("busca 1");
        now = now.plus(Duration.ofMinutes(31));
        assertThat(titles("Dev Java")).containsExactly("busca 2");
    }

    @Test
    void usesTheOldCopyWhileTheSourceIsDown() {
        titles("Dev Java");
        now = now.plus(Duration.ofHours(2));
        isSourceDown = true;
        assertThat(titles("Dev Java")).containsExactly("busca 1");
        assertThatThrownBy(() -> board.search("Dev Python")).isInstanceOf(JobBoardUnavailableException.class);
    }

    @Test
    void onlyOneInstanceRenewsAtATime() {
        titles("Dev Java");
        now = now.plus(Duration.ofHours(1));
        isLockedElsewhere = true;
        assertThat(titles("Dev Java")).containsExactly("busca 1");
        assertThat(searches).isEqualTo(1);
    }

    private List<String> titles(String search) {
        return board.search(search).stream().map(Job::title).toList();
    }

    private List<Job> searchSource(String title) {
        if (isSourceDown) {
            throw new JobBoardUnavailableException("Fonte", 503);
        }
        searches++;
        return List.of(new Job("https://a.gupy.io/" + searches, "busca " + searches, "Acme", "", null, "", ""));
    }

    private class TestClock extends Clock {

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private class TestLocks implements LockManager {

        @Override
        public boolean acquire(String name, Duration duration) {
            return !isLockedElsewhere;
        }

        @Override
        public void release(String name) {}
    }

    private static class MemoryCache implements CacheStore {

        private final Map<String, Object> values = new HashMap<>();

        @Override
        public <T> Optional<T> find(String key, Class<T> type) {
            return Optional.ofNullable(type.cast(values.get(key)));
        }

        @Override
        public void fill(String key, Object value, Duration timeToLive) {
            values.putIfAbsent(key, value);
        }

        @Override
        public void put(String key, Object value, Duration timeToLive) {
            values.put(key, value);
        }
    }
}
