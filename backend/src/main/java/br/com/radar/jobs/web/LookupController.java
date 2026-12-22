package br.com.radar.jobs.web;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.web.CurrentUser;
import br.com.radar.jobs.application.JobLookupService;
import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobIdentity;
import br.com.radar.shared.security.RateLimiter;
import br.com.radar.shared.web.ApiException;
import java.time.Duration;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class LookupController {

    record LookupRequest(String title, String company) {

        LookupRequest {
            title = Objects.requireNonNullElse(title, "").strip();
            company = Objects.requireNonNullElse(company, "").strip();
        }

        boolean isValid() {
            return !title.isEmpty() && !company.isEmpty() && title.length() <= MAX_LENGTH && company.length() <= MAX_LENGTH;
        }
    }

    record LookupResponse(String title, String company, String location, String description, String logo) {

        static LookupResponse of(Job job) {
            return new LookupResponse(job.title(), job.company(), job.location(), job.description(), job.logo());
        }
    }

    private static final int MAX_LENGTH = 200;
    private static final int LOOKUPS_PER_HOUR = 60;

    private final JobLookupService lookup;
    private final RateLimiter rateLimiter;

    LookupController(JobLookupService lookup, RateLimiter rateLimiter) {
        this.lookup = lookup;
        this.rateLimiter = rateLimiter;
    }

    /** 204 quando não há uma vaga igual. */
    @PostMapping("/api/jobs/lookup")
    ResponseEntity<LookupResponse> find(@CurrentUser User user, @RequestBody LookupRequest request) {
        if (!request.isValid()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_request");
        }
        rateLimiter.consume("lookup:" + user.id(), LOOKUPS_PER_HOUR, Duration.ofHours(1));
        return lookup.find(new JobIdentity(request.title(), request.company()))
                .map(job -> ResponseEntity.ok(LookupResponse.of(job)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }
}
