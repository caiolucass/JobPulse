package br.com.radar.notification.application;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.jobs.domain.Job;
import br.com.radar.notification.domain.MatchedJob;
import br.com.radar.notification.domain.NotificationChannel;
import br.com.radar.notification.domain.PushMessage;
import br.com.radar.notification.domain.PushSubscriptionRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

@Component
class PushChannel implements NotificationChannel {

    private static final int TITLES_SHOWN = 3;

    private final PushSubscriptionRepository subscriptions;
    private final UserRepository users;
    private final PushService push;

    PushChannel(PushSubscriptionRepository subscriptions, UserRepository users, PushService push) {
        this.subscriptions = subscriptions;
        this.users = users;
        this.push = push;
    }

    @Override
    public List<User> recipients() {
        return subscriptions.findUserIds().stream().map(users::findById).flatMap(Optional::stream).toList();
    }

    @Override
    public Optional<Instant> lastSentAt(User user) {
        return subscriptions.findLastSentAt(user.id());
    }

    @Override
    public void send(User user, List<MatchedJob> matches) {
        push.sendToAll(user.id(), matches.size() == 1 ? single(matches.getFirst()) : several(matches));
    }

    @Override
    public void sendSummary(User user) {
        push.sendToAll(user.id(), new PushMessage("Resumo de hoje", "Seu resumo de hoje está pronto. Abra o JobPulse para ver.", "avisos"));
    }

    @Override
    public void markSent(User user, Instant sentAt) {
        subscriptions.markSent(user.id(), sentAt);
    }

    private static PushMessage single(MatchedJob match) {
        Job job = match.job();
        String place = Stream.of(job.company(), job.location()).filter(part -> !part.isBlank()).collect(Collectors.joining(" · "));
        return new PushMessage("Vaga compatível: " + job.title(), place, "vaga-" + job.id());
    }

    private static PushMessage several(List<MatchedJob> matches) {
        String titles = matches.stream().limit(TITLES_SHOWN).map(match -> match.job().title()).collect(Collectors.joining(", "));
        return new PushMessage(matches.size() + " vagas compatíveis com você", titles, "avisos");
    }
}
