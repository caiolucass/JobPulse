package br.com.radar.notification.application;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.jobs.application.JobDiscoveryService;
import br.com.radar.jobs.domain.JobMatcher;
import br.com.radar.jobs.domain.JobRepository;
import br.com.radar.jobs.domain.SearchProfile;
import br.com.radar.notification.domain.EmailDeliveryException;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.notification.domain.MatchedJob;
import br.com.radar.shared.security.LockManager;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Rodada diária: busca vagas para cada assinante e envia as compatíveis que ele ainda não recebeu. */
@Service
public class DigestService {

    public record Summary(int subscribers, int jobsSent, int failures) {}

    private static final Logger log = LoggerFactory.getLogger(DigestService.class);
    private static final Duration LOCK = Duration.ofMinutes(10);
    private static final Duration FIRST_DIGEST_RANGE = Duration.ofDays(2);

    private final UserRepository users;
    private final AccessPolicy accessPolicy;
    private final JobDiscoveryService discovery;
    private final JobRepository jobs;
    private final JobMatcher matcher;
    private final EmailComposer composer;
    private final EmailSender emailSender;
    private final LockManager locks;

    DigestService(UserRepository users, AccessPolicy accessPolicy, JobDiscoveryService discovery, JobRepository jobs,
            JobMatcher matcher, EmailComposer composer, EmailSender emailSender, LockManager locks) {
        this.users = users;
        this.accessPolicy = accessPolicy;
        this.discovery = discovery;
        this.jobs = jobs;
        this.matcher = matcher;
        this.composer = composer;
        this.emailSender = emailSender;
        this.locks = locks;
    }

    public Summary sendAll() {
        List<User> subscribers = users.findDigestSubscribers().stream().filter(user -> accessPolicy.allows(user.email())).toList();
        int jobsSent = 0;
        int failures = 0;
        for (User user : subscribers) {
            try {
                jobsSent += sendOnce(user);
            } catch (RuntimeException e) {
                // Uma conta com problema não impede as outras.
                failures++;
                log.error("Rodada falhou: {}", e instanceof EmailDeliveryException ? e.getMessage() : e.getClass().getName());
            }
        }
        return new Summary(subscribers.size(), jobsSent, failures);
    }

    /** A Vercel pode chamar a mesma rodada duas vezes: a trava deixa passar só uma. */
    private int sendOnce(User user) {
        String lock = "digest:" + user.id();
        if (!locks.acquire(lock, LOCK)) {
            return 0;
        }
        try {
            return send(user, Instant.now().truncatedTo(ChronoUnit.MILLIS));
        } finally {
            locks.release(lock);
        }
    }

    private int send(User user, Instant now) {
        discovery.discover(user.id(), now);
        List<MatchedJob> matches = unsentMatches(user, now);
        if (matches.isEmpty()) {
            return 0;
        }
        emailSender.send(composer.digest(user, matches));
        // Só avança depois do envio: se falhar, amanhã tenta de novo.
        users.markDigestSent(user.id(), now);
        return matches.size();
    }

    private List<MatchedJob> unsentMatches(User user, Instant now) {
        SearchProfile profile = jobs.findProfile(user.id());
        Instant since = user.digest().lastSentAt().orElse(now.minus(FIRST_DIGEST_RANGE));
        return jobs.findUnreadMatches(user.id(), since).stream()
                .map(job -> new MatchedJob(job, matcher.match(job, profile).commonTechnologies()))
                .sorted(Comparator.comparingInt((MatchedJob match) -> match.commonTechnologies().size()).reversed())
                .toList();
    }
}
