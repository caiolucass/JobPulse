package br.com.radar.notification.web;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.web.CurrentUser;
import br.com.radar.notification.application.NotificationCenterService;
import br.com.radar.notification.domain.UserNotification;
import br.com.radar.shared.web.ApiException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** A central só mostra e marca os avisos da própria conta: o id vem da sessão. */
@RestController
@RequestMapping("/api/notifications")
class NotificationCenterController {

    record Item(UUID id, String title, String body, String route, Instant createdAt, boolean read) {

        static Item of(UserNotification notification) {
            return new Item(notification.id(), notification.title(), notification.body(), notification.route(),
                    notification.createdAt(), notification.read());
        }
    }

    record CenterResponse(List<Item> notifications, int unread) {}

    private final NotificationCenterService center;

    NotificationCenterController(NotificationCenterService center) {
        this.center = center;
    }

    @GetMapping
    CenterResponse list(@CurrentUser User user) {
        var result = center.center(user.id());
        return new CenterResponse(result.notifications().stream().map(Item::of).toList(), result.unread());
    }

    @PostMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void markRead(@CurrentUser User user, @PathVariable UUID id) {
        if (!center.markRead(user.id(), id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "not_found");
        }
    }

    @PostMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void markAllRead(@CurrentUser User user) {
        center.markAllRead(user.id());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@CurrentUser User user, @PathVariable UUID id) {
        if (!center.delete(user.id(), id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "not_found");
        }
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteAll(@CurrentUser User user) {
        center.deleteAll(user.id());
    }
}
