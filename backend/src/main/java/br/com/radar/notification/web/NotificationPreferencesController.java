package br.com.radar.notification.web;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.web.CurrentUser;
import br.com.radar.notification.application.NotificationPreferencesService;
import br.com.radar.shared.security.RateLimiter;
import java.time.Duration;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Tipos de aviso, horário do resumo e o aviso de currículo pronto. */
@RestController
@RequestMapping("/api/notifications")
class NotificationPreferencesController {

    record PreferencesRequest(boolean matchedJobs, boolean resumeReady, boolean dailySummary, int digestHour,
            String timezone) {}

    record ResumeReadyRequest(String jobId) {}

    private static final int RESUME_NOTICES_PER_HOUR = 10;

    private final NotificationPreferencesService preferences;
    private final RateLimiter rateLimiter;

    NotificationPreferencesController(NotificationPreferencesService preferences, RateLimiter rateLimiter) {
        this.preferences = preferences;
        this.rateLimiter = rateLimiter;
    }

    @PutMapping("/preferences")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void update(@CurrentUser User user, @RequestBody PreferencesRequest request) {
        preferences.update(user.id(), request.matchedJobs(), request.resumeReady(), request.dailySummary(),
                request.digestHour(), request.timezone());
    }

    @PostMapping("/resume-ready")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resumeReady(@CurrentUser User user, @RequestBody ResumeReadyRequest request) {
        rateLimiter.consume("resume-ready:" + user.id(), RESUME_NOTICES_PER_HOUR, Duration.ofHours(1));
        preferences.notifyResumeReady(user, request.jobId());
    }
}
