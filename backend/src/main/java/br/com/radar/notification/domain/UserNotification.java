package br.com.radar.notification.domain;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** Um aviso que o servidor mandou para a conta. route: a tela que abre ao tocar, como "vaga-abc". */
public record UserNotification(UUID id, String title, String body, String route, Instant createdAt, Instant readAt) {

    public UserNotification {
        Objects.requireNonNull(id);
        title = Objects.requireNonNullElse(title, "");
        body = Objects.requireNonNullElse(body, "");
        route = Objects.requireNonNullElse(route, "avisos");
        Objects.requireNonNull(createdAt);
    }

    public boolean read() {
        return readAt != null;
    }
}
