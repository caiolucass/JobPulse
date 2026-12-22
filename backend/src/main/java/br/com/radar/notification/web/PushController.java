package br.com.radar.notification.web;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.web.CurrentUser;
import br.com.radar.notification.application.PushService;
import br.com.radar.notification.domain.PushDeliveryException;
import br.com.radar.notification.domain.PushSubscription;
import br.com.radar.shared.security.RateLimiter;
import br.com.radar.shared.web.ApiException;
import java.time.Duration;
import java.util.Base64;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/push")
class PushController {

    record KeyResponse(String publicKey) {}

    record Keys(String p256dh, String auth) {}

    /** No formato de PushSubscription.toJSON() do navegador. */
    record SubscriptionRequest(String endpoint, Keys keys) {

        PushSubscription toSubscription() {
            if (keys == null || keys.p256dh() == null || keys.auth() == null) {
                throw new IllegalArgumentException("Faltam as chaves");
            }
            return new PushSubscription(endpoint, Base64.getUrlDecoder().decode(keys.p256dh()), Base64.getUrlDecoder().decode(keys.auth()));
        }
    }

    private static final int TESTS_PER_HOUR = 10;

    private final PushService push;
    private final RateLimiter rateLimiter;

    PushController(PushService push, RateLimiter rateLimiter) {
        this.push = push;
        this.rateLimiter = rateLimiter;
    }

    @GetMapping("/key")
    KeyResponse key(@CurrentUser User user) {
        return new KeyResponse(Base64.getUrlEncoder().withoutPadding().encodeToString(push.publicKey()));
    }

    @PostMapping("/subscribe")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void subscribe(@CurrentUser User user, @RequestBody SubscriptionRequest request) {
        try {
            push.subscribe(user.id(), request.toSubscription());
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "push_unsupported");
        }
    }

    @PostMapping("/unsubscribe")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void unsubscribe(@CurrentUser User user, @RequestBody SubscriptionRequest request) {
        if (request.endpoint() != null) {
            push.unsubscribe(user.id(), request.endpoint());
        }
    }

    @PostMapping("/test")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void sendTest(@CurrentUser User user) {
        rateLimiter.consume("push-test:" + user.id(), TESTS_PER_HOUR, Duration.ofHours(1));
        try {
            push.sendTest(user.id());
        } catch (PushDeliveryException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "push_failed");
        }
    }
}
