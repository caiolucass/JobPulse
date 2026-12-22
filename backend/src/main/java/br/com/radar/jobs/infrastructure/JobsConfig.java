package br.com.radar.jobs.infrastructure;

import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobMatcher;
import br.com.radar.jobs.domain.TechnologyCatalog;
import br.com.radar.shared.cache.CacheStore;
import br.com.radar.shared.security.LockManager;
import java.io.IOException;
import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Configuration
public class JobsConfig {

    @Bean
    @Primary
    JobBoard jobBoard(GupyJobBoard gupy, CacheStore cache, LockManager locks) {
        return new CachedJobBoard(gupy, cache, locks, Clock.systemUTC());
    }

    @Bean
    JobMatcher jobMatcher(JsonMapper json) throws IOException {
        return new JobMatcher(readCatalog(json));
    }

    public static TechnologyCatalog readCatalog(JsonMapper json) throws IOException {
        try (var input = new ClassPathResource("technologies.json").getInputStream()) {
            JsonNode root = json.readTree(input);
            Map<String, String> expressions = new LinkedHashMap<>();
            root.path("technologies").properties().forEach(entry -> expressions.put(entry.getKey(), entry.getValue().asString()));
            Set<String> languages = new LinkedHashSet<>();
            root.path("languages").forEach(language -> languages.add(language.asString()));
            return new TechnologyCatalog(expressions, languages);
        }
    }
}
