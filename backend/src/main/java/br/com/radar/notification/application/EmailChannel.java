package br.com.radar.notification.application;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.notification.domain.MatchedJob;
import br.com.radar.notification.domain.NotificationChannel;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Component;

@Component
class EmailChannel implements NotificationChannel {

    private final UserRepository users;
    private final EmailComposer composer;
    private final EmailSender sender;

    EmailChannel(UserRepository users, EmailComposer composer, EmailSender sender) {
        this.users = users;
        this.composer = composer;
        this.sender = sender;
    }

    @Override
    public List<User> recipients() {
        // Sem serviço de e-mail configurado o canal não está ativo: entrar na rodada
        // só faria o digest falhar todo dia para quem ligou o e-mail.
        return sender.isConfigured() ? users.findDigestSubscribers() : List.of();
    }

    @Override
    public Optional<Instant> lastSentAt(User user) {
        return user.digest().lastSentAt();
    }

    @Override
    public void send(User user, List<MatchedJob> matches) {
        sender.send(composer.digest(user, matches));
    }

    @Override
    public void sendSummary(User user) {
        sender.send(composer.summary(user));
    }

    @Override
    public void markSent(User user, Instant sentAt) {
        users.markDigestSent(user.id(), sentAt);
    }
}
