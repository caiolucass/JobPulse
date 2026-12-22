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
import java.util.Objects;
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

    /** No formato de PushSubscription.toJSON() do navegador. O que faltar chega vazio, e o domínio recusa. */
    record SubscriptionRequest(String endpoint, Keys keys) {

        SubscriptionRequest {
            endpoint = Objects.requireNonNullElse(endpoint, "");
            keys = Objects.requireNonNullElse(keys, new Keys("", ""));
        }

        PushSubscription toSubscription() {
            return new PushSubscription(endpoint, decode(keys.p256dh()), decode(keys.auth()));
        }

        private static byte[] decode(String base64) {
            return Base64.getUrlDecoder().decode(Objects.requireNonNullElse(base64, ""));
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
        push.unsubscribe(user.id(), request.endpoint());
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
