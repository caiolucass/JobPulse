package br.com.radar.jobs.web;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.web.CurrentUser;
import br.com.radar.jobs.application.JobDiscoveryService;
import br.com.radar.jobs.application.JobDiscoveryService.Discovery;
import br.com.radar.shared.security.RateLimiter;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class DiscoveryController {

    private static final int SEARCHES_PER_HOUR = 10;

    private final JobDiscoveryService discovery;
    private final RateLimiter rateLimiter;

    DiscoveryController(JobDiscoveryService discovery, RateLimiter rateLimiter) {
        this.discovery = discovery;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/api/jobs/discover")
    Discovery discover(@CurrentUser User user) {
        rateLimiter.consume("discover:" + user.id(), SEARCHES_PER_HOUR, Duration.ofHours(1));
        return discovery.discover(user.id(), Instant.now().truncatedTo(ChronoUnit.MILLIS));
    }
}
