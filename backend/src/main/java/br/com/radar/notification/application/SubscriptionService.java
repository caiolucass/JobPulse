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
    private final NotificationCenterService center;

    SubscriptionService(UserRepository users, EmailComposer composer, EmailSender emailSender, NotificationCenterService center) {
        this.users = users;
        this.composer = composer;
        this.emailSender = emailSender;
        this.center = center;
    }

    public void change(UUID userId, boolean active) {
        users.changeDigestSubscription(userId, active);
    }

    public void sendTest(User user) {
        emailSender.send(composer.test(user));
        center.record(user.id(), "Teste por e-mail", "É por aqui que chegam as vagas compatíveis com você.", "avisos");
    }

    public boolean isValidToken(UUID token) {
        return users.findByUnsubscribeToken(token).isPresent();
    }

    public void unsubscribe(UUID token) {
        users.findByUnsubscribeToken(token).ifPresent(user -> change(user.id(), false));
    }
}
