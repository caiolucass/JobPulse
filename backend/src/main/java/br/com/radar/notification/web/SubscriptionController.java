package br.com.radar.notification.web;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.web.CurrentUser;
import br.com.radar.notification.application.SubscriptionService;
import br.com.radar.shared.security.RateLimiter;
import java.time.Duration;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/digest")
class SubscriptionController {

    record SubscriptionRequest(boolean active) {}

    private static final int TESTS_PER_HOUR = 5;

    private final SubscriptionService subscriptions;
    private final RateLimiter rateLimiter;

    SubscriptionController(SubscriptionService subscriptions, RateLimiter rateLimiter) {
        this.subscriptions = subscriptions;
        this.rateLimiter = rateLimiter;
    }

    @PutMapping("/subscription")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void change(@CurrentUser User user, @RequestBody SubscriptionRequest request) {
        subscriptions.change(user.id(), request.active());
    }

    @PostMapping("/test")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void sendTest(@CurrentUser User user) {
        rateLimiter.consume("email-test:" + user.id(), TESTS_PER_HOUR, Duration.ofHours(1));
        subscriptions.sendTest(user);
    }
}
