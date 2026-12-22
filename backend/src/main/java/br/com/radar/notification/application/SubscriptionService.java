package br.com.radar.notification.application;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.notification.domain.EmailSender;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class SubscriptionService {

    private final UserRepository users;
    private final EmailComposer composer;
    private final EmailSender emailSender;

    SubscriptionService(UserRepository users, EmailComposer composer, EmailSender emailSender) {
        this.users = users;
        this.composer = composer;
        this.emailSender = emailSender;
    }

    public void change(UUID userId, boolean active) {
        users.changeDigestSubscription(userId, active);
    }

    public void sendTest(User user) {
        emailSender.send(composer.test(user));
    }

    public boolean isValidToken(UUID token) {
        return users.findByUnsubscribeToken(token).isPresent();
    }

    public void unsubscribe(UUID token) {
        users.findByUnsubscribeToken(token).ifPresent(user -> change(user.id(), false));
    }
}
