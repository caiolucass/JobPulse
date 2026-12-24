package br.com.radar.notification.application;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.AllowedEmail;
import br.com.radar.identity.domain.AllowedEmailRepository;
import br.com.radar.identity.domain.SignIn;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.jobs.application.JobDiscoveryService;
import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoards;
import br.com.radar.jobs.domain.JobMatcher;
import br.com.radar.jobs.domain.JobRepository;
import br.com.radar.jobs.domain.SearchProfile;
import br.com.radar.jobs.infrastructure.JobsConfig;
import br.com.radar.notification.domain.Email;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.notification.domain.MatchedJob;
import br.com.radar.notification.domain.NotificationChannel;
import br.com.radar.notification.domain.NotificationHistoryRepository;
import br.com.radar.notification.domain.NotificationPreferences;
import br.com.radar.notification.domain.NotificationPreferencesRepository;
import br.com.radar.notification.domain.UserNotification;
import br.com.radar.shared.config.AppProperties;
import br.com.radar.shared.security.LockManager;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class DigestServiceTest {

    private static final String SECRET_TITLE = "Vaga Secreta Java";

    private final User user = new User(UUID.randomUUID(), "ana@exemplo.com", Instant.now(),
            new User.DigestSubscription(true, Optional.empty(), UUID.randomUUID()));
    private final List<String> sentTitles = new ArrayList<>();
    private final List<UserNotification> history = new ArrayList<>();
    private int summaries;

    @Test
    void matchedJobsOffWithDailySummaryOnSendsOnlyGenericSummary() throws Exception {
        var summary = digest(false, true).sendAll();
        assertThat(summary.deliveries()).isEqualTo(1);
        assertThat(summary.failures()).isZero();
        assertThat(summaries).isEqualTo(1);
        assertThat(sentTitles).as("título de vaga não sai com vaga compatível desligada").isEmpty();
        assertThat(history).hasSize(1);
        assertThat(history.getFirst().title() + history.getFirst().body()).doesNotContain(SECRET_TITLE);
    }

    @Test
    void matchedJobsOnStillSendsJobTitles() throws Exception {
        var summary = digest(true, true).sendAll();
        assertThat(summary.failures()).isZero();
        assertThat(sentTitles).containsExactly(SECRET_TITLE);
        assertThat(summaries).isZero();
    }

    @Test
    void unconfiguredEmailChannelIsNotActive() {
        var composer = new EmailComposer(new AppProperties("https://exemplo.com", "", List.of(), 100, false));
        assertThat(new EmailChannel(users(), composer, sender(false)).recipients())
                .as("sem serviço de e-mail, o canal não entra na rodada")
                .isEmpty();
        assertThat(new EmailChannel(users(), composer, sender(true)).recipients()).containsExactly(user);
        // O resumo genérico não carrega título de vaga.
        assertThat(composer.summary(user).text()).doesNotContain(SECRET_TITLE);
        assertThat(composer.summary(user).subject()).doesNotContain(SECRET_TITLE);
    }

    private DigestService digest(boolean matchedJobs, boolean dailySummary) throws Exception {
        NotificationChannel channel = new NotificationChannel() {
            @Override
            public List<User> recipients() {
                return List.of(user);
            }

            @Override
            public Optional<Instant> lastSentAt(User recipient) {
                return Optional.empty();
            }

            @Override
            public void send(User recipient, List<MatchedJob> matches) {
                matches.forEach(match -> sentTitles.add(match.job().title()));
            }

            @Override
            public void sendSummary(User recipient) {
                summaries++;
            }

            @Override
            public void markSent(User recipient, Instant sentAt) {}
        };
        var matcher = new JobMatcher(JobsConfig.readCatalog(JsonMapper.builder().build()));
        var center = new NotificationCenterService(historyRepository());
        var preferences = new NotificationPreferencesService(
                preferencesRepository(matchedJobs, dailySummary), null, null, null, center);
        LockManager locks = new LockManager() {
            @Override
            public boolean acquire(String name, Duration duration) {
                return true;
            }

            @Override
            public void release(String name) {}
        };
        return new DigestService(List.of(channel), new AccessPolicy(List.of(user.email()), allowedEmails()),
                new JobDiscoveryService(jobs(), new JobBoards(List.of()), matcher), jobs(), matcher, locks,
                center, preferences);
    }

    private JobRepository jobs() {
        return new JobRepository() {
            @Override
            public SearchProfile findProfile(UUID userId) {
                return SearchProfile.of("Desenvolvedor Java", "Java, Spring", "", 1);
            }

            @Override
            public Set<String> findJobIds(UUID userId) {
                return Set.of();
            }

            @Override
            public void add(UUID userId, Job job, Instant foundAt) {}

            @Override
            public void addMatchAlert(UUID userId, Job job, Instant foundAt) {}

            @Override
            public int removeExpired(UUID userId, LocalDate today) {
                return 0;
            }

            @Override
            public List<Job> findUnreadMatches(UUID userId, Instant since) {
                return List.of(new Job("https://a.gupy.io/1", SECRET_TITLE, "Acme", "Remoto",
                        LocalDate.now(), "Java e Spring", ""));
            }
        };
    }

    private NotificationPreferencesRepository preferencesRepository(boolean matchedJobs, boolean dailySummary) {
        return new NotificationPreferencesRepository() {
            private NotificationPreferences current = new NotificationPreferences(
                    matchedJobs, false, dailySummary, 8, "America/Sao_Paulo", null);

            @Override
            public Optional<NotificationPreferences> findByUser(UUID userId) {
                return Optional.of(current);
            }

            @Override
            public void save(UUID userId, NotificationPreferences preferences) {
                current = preferences;
            }
        };
    }

    private NotificationHistoryRepository historyRepository() {
        return new NotificationHistoryRepository() {
            @Override
            public void save(UUID userId, UserNotification notification) {
                history.add(notification);
            }

            @Override
            public List<UserNotification> findByUser(UUID userId, int limit) {
                return history;
            }

            @Override
            public boolean markRead(UUID userId, UUID notificationId) {
                return false;
            }

            @Override
            public void markAllRead(UUID userId) {}

            @Override
            public boolean delete(UUID userId, UUID notificationId) {
                return false;
            }

            @Override
            public void deleteAll(UUID userId) {}
        };
    }

    private static AllowedEmailRepository allowedEmails() {
        return new AllowedEmailRepository() {
            @Override
            public boolean contains(String email) {
                return false;
            }

            @Override
            public List<AllowedEmail> findAll() {
                return List.of();
            }

            @Override
            public boolean add(String email, String addedBy) {
                return false;
            }

            @Override
            public boolean remove(String email) {
                return false;
            }
        };
    }

    private UserRepository users() {
        return new UserRepository() {
            @Override
            public User findOrCreate(String email, String name) {
                return user;
            }

            @Override
            public Optional<User> findById(UUID id) {
                return Optional.of(user);
            }

            @Override
            public Optional<User> findByEmail(String email) {
                return Optional.of(user);
            }

            @Override
            public Optional<User> findByUnsubscribeToken(UUID token) {
                return Optional.of(user);
            }

            @Override
            public List<User> findDigestSubscribers() {
                return List.of(user);
            }

            @Override
            public void changeDigestSubscription(UUID id, boolean active) {}

            @Override
            public void markDigestSent(UUID id, Instant sentAt) {}

            @Override
            public void invalidateSessions(UUID id, Instant openedBefore) {}

            @Override
            public void recordSignIn(UUID id, String provider, String device) {}

            @Override
            public List<SignIn> findRecentSignIns(UUID id) {
                return List.of();
            }

            @Override
            public void delete(UUID id) {}
        };
    }

    private static EmailSender sender(boolean configured) {
        return new EmailSender() {
            @Override
            public boolean isConfigured() {
                return configured;
            }

            @Override
            public void send(Email email) {}
        };
    }
}
