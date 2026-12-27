package br.com.radar.notification.application;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.jobs.application.JobDiscoveryService;
import br.com.radar.jobs.domain.JobMatcher;
import br.com.radar.jobs.domain.JobRepository;
import br.com.radar.jobs.domain.SearchProfile;
import br.com.radar.notification.domain.EmailDeliveryException;
import br.com.radar.notification.domain.MatchedJob;
import br.com.radar.notification.domain.NotificationChannel;
import br.com.radar.notification.domain.NotificationPreferences;
import br.com.radar.notification.domain.PushDeliveryException;
import br.com.radar.notification.domain.WhatsAppDeliveryException;
import br.com.radar.shared.security.LockManager;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Rodada diária: a chamada chega de hora em hora e cada pessoa só entra na
 * hora que escolheu, no fuso dela. A rodada parte das preferências de aviso:
 * quem escolheu tipos/horário entra mesmo sem canal ligado, e o resumo cai na
 * central. Canal (e-mail, push) é só entrega: envia, em cada canal ligado, as
 * compatíveis que ela ainda não recebeu ali; quem ligou o resumo recebe também
 * o aviso de que hoje não apareceu nada novo.
 */
@Service
public class DigestService {

    /** deliveries: quantos avisos saíram, somando os canais. */
    public record Summary(int subscribers, int deliveries, int failures) {

        private Summary plus(Summary other) {
            return new Summary(subscribers + other.subscribers, deliveries + other.deliveries, failures + other.failures);
        }
    }

    private record Subscriber(User user, NotificationChannel channel) {}

    private record Round(User user, List<Subscriber> subscriptions) {}

    private static final Logger log = LoggerFactory.getLogger(DigestService.class);
    /** Menos que o tamanho do pool do banco, para sobrar conexão a quem está usando o app. */
    private static final int PARALLEL_USERS = 3;
    private static final Duration LOCK = Duration.ofMinutes(10);
    private static final Duration FIRST_DIGEST_RANGE = Duration.ofDays(2);

    private final List<NotificationChannel> channels;
    private final AccessPolicy accessPolicy;
    private final JobDiscoveryService discovery;
    private final JobRepository jobs;
    private final JobMatcher matcher;
    private final LockManager locks;
    private final NotificationCenterService center;
    private final NotificationPreferencesService preferences;
    private final UserRepository users;

    DigestService(List<NotificationChannel> channels, AccessPolicy accessPolicy, JobDiscoveryService discovery, JobRepository jobs,
            JobMatcher matcher, LockManager locks, NotificationCenterService center, NotificationPreferencesService preferences,
            UserRepository users) {
        this.channels = channels;
        this.accessPolicy = accessPolicy;
        this.discovery = discovery;
        this.jobs = jobs;
        this.matcher = matcher;
        this.locks = locks;
        this.center = center;
        this.preferences = preferences;
        this.users = users;
    }

    public Summary sendAll() {
        Instant now = Instant.now();
        var slots = new Semaphore(PARALLEL_USERS);
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<CompletableFuture<Summary>> running = rounds().stream()
                    .filter(round -> preferences.get(round.user().id()).isDue(now))
                    .map(round -> CompletableFuture.supplyAsync(() -> sendWithin(slots, round), executor))
                    .toList();
            return running.stream().map(CompletableFuture::join).reduce(new Summary(0, 0, 0), Summary::plus);
        }
    }

    private Summary sendWithin(Semaphore slots, Round round) {
        slots.acquireUninterruptibly();
        try {
            return sendOnce(round);
        } finally {
            slots.release();
        }
    }

    /** Preferências mandam na rodada; canais só acrescentam entrega a quem os ligou. */
    private List<Round> rounds() {
        Map<UUID, User> people = new LinkedHashMap<>();
        Map<UUID, List<Subscriber>> byUser = new LinkedHashMap<>();
        for (UUID userId : preferences.userIds()) {
            users.findById(userId).ifPresent(user -> people.put(user.id(), user));
        }
        for (NotificationChannel channel : channels) {
            for (User user : channel.recipients()) {
                people.putIfAbsent(user.id(), user);
                byUser.computeIfAbsent(user.id(), id -> new ArrayList<>()).add(new Subscriber(user, channel));
            }
        }
        return people.values().stream()
                .filter(user -> accessPolicy.allows(user.email()))
                .map(user -> new Round(user, byUser.getOrDefault(user.id(), List.of())))
                .toList();
    }

    /** A chamada pode repetir na mesma hora: a trava e o dia marcado deixam passar só uma rodada. */
    private Summary sendOnce(Round round) {
        UUID userId = round.user().id();
        List<Subscriber> subscriptions = round.subscriptions();
        NotificationPreferences choice = preferences.get(userId);
        if (!choice.wantsDigest()) {
            return new Summary(1, 0, 0);
        }
        String lock = "digest:" + userId;
        try {
            if (!locks.acquire(lock, LOCK)) {
                return new Summary(1, 0, 0);
            }
        } catch (RuntimeException e) {
            logWithoutContent(e);
            return new Summary(1, 0, 1);
        }
        try {
            Instant now = Instant.now().truncatedTo(ChronoUnit.MILLIS);
            discovery.discover(userId, now);
            int deliveries = 0;
            int failures = 0;
            List<MatchedJob> delivered = List.of();
            boolean summaryDelivered = false;
            for (Subscriber subscriber : subscriptions) {
                if (subscriber.channel().requiresScheduleWindow() && !choice.isDueStrict(now)) {
                    continue;
                }
                try {
                    List<MatchedJob> sent = send(subscriber.user(), subscriber.channel(), now, choice);
                    deliveries += sent.isEmpty() && !choice.dailySummary() ? 0 : 1;
                    summaryDelivered |= sent.isEmpty() && choice.dailySummary();
                    if (delivered.isEmpty()) {
                        delivered = sent;
                    }
                } catch (RuntimeException e) {
                    // Um canal com problema não impede o outro.
                    failures++;
                    logWithoutContent(e);
                }
            }
            // Sem canal ligado, a central é a entrega: resumo/vagas caem nela.
            if (subscriptions.isEmpty()) {
                if (choice.matchedJobs()) {
                    delivered = unsentMatches(round.user(), choice.digestSince(now));
                }
                summaryDelivered = delivered.isEmpty() && choice.dailySummary();
                deliveries = delivered.isEmpty() && !summaryDelivered ? 0 : 1;
            }
            // No histórico entra uma vez só, mesmo saindo por e-mail e notificação.
            // Com falha parcial, a central espera a nova tentativa dar certo em
            // todos os canais: gravar agora duplicaria o aviso no retry.
            if (failures == 0 && !delivered.isEmpty()) {
                record(userId, delivered);
            } else if (failures == 0 && summaryDelivered) {
                center.record(userId, "Resumo de hoje", "Seu resumo de hoje está pronto. Abra o JobPulse para ver.", "avisos");
            }
            // Só marca o dia quando deu certo: se falhar, a próxima chamada tenta de novo.
            if (failures == 0) {
                preferences.markDigestDone(userId, choice.localDate(now));
            }
            return new Summary(1, deliveries, failures);
        } catch (RuntimeException e) {
            // Uma conta com problema não impede as outras.
            logWithoutContent(e);
            return new Summary(1, 0, 1);
        } finally {
            locks.release(lock);
        }
    }

    /** As vagas que saíram neste canal, ou vazio quando saiu só o resumo genérico. */
    private List<MatchedJob> send(User user, NotificationChannel channel, Instant now, NotificationPreferences choice) {
        // Vaga compatível desligada manda no resumo: com o resumo ligado sai só o
        // aviso genérico, sem título de vaga, mesmo havendo vaga nova esperando.
        if (!choice.matchedJobs()) {
            // Tipo desligado não avança o cursor: ao religar, as vagas do
            // período desligado ainda podem ser avisadas.
            if (choice.dailySummary()) {
                channel.sendSummary(user);
            }
            return List.of();
        }
        List<MatchedJob> matches = unsentMatches(user, channel.lastSentAt(user).orElse(now.minus(FIRST_DIGEST_RANGE)));
        if (matches.isEmpty()) {
            if (choice.dailySummary()) {
                channel.sendSummary(user);
                channel.markSent(user, now);
            }
            return List.of();
        }
        channel.send(user, matches);
        // Só avança depois do envio: se falhar, amanhã tenta de novo.
        channel.markSent(user, now);
        return matches;
    }

    private void record(UUID userId, List<MatchedJob> matches) {
        if (matches.size() == 1) {
            var job = matches.getFirst().job();
            String place = Stream.of(job.company(), job.location())
                    .filter(part -> !part.isBlank()).collect(Collectors.joining(" · "));
            center.record(userId, "Vaga compatível: " + job.title(), place, "vaga-" + job.id());
            return;
        }
        String titles = matches.stream().limit(3).map(match -> match.job().title())
                .collect(Collectors.joining(", "));
        center.record(userId, matches.size() + " vagas compatíveis com você", titles, "avisos");
    }

    private List<MatchedJob> unsentMatches(User user, Instant since) {
        SearchProfile profile = jobs.findProfile(user.id());
        return jobs.findUnreadMatches(user.id(), since).stream()
                .map(job -> new MatchedJob(job, matcher.match(job, profile).commonTechnologies()))
                .sorted(Comparator.comparingInt((MatchedJob match) -> match.commonTechnologies().size()).reversed())
                .toList();
    }

    /** Só mensagens nossas vão para o log: a de outro erro pode trazer trecho do currículo. */
    private static void logWithoutContent(RuntimeException e) {
        boolean isOurs = e instanceof EmailDeliveryException || e instanceof PushDeliveryException || e instanceof WhatsAppDeliveryException;
        log.error("Rodada falhou: {}", isOurs ? e.getMessage() : e.getClass().getName());
    }
}
