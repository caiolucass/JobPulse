package br.com.radar.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.AccessRequest;
import br.com.radar.identity.domain.AccessRequestRepository;
import br.com.radar.identity.domain.AllowedEmail;
import br.com.radar.identity.domain.AllowedEmailRepository;
import br.com.radar.identity.domain.SignIn;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.notification.application.NotificationCenterService;
import br.com.radar.notification.domain.NotificationHistoryRepository;
import br.com.radar.notification.domain.UserNotification;
import br.com.radar.shared.security.RateLimitExceededException;
import br.com.radar.shared.security.RateLimiter;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** O teto diário não pode virar oráculo de quem já tem acesso. */
class AccessRequestServiceTest {

    private final List<String> added = new ArrayList<>();
    private final Set<String> pending = new HashSet<>(Set.of("pendente@exemplo.com"));
    private int consumed;
    private boolean capExceeded;

    @Test
    void dailyCapExceededAnswersTheSameForNewAllowedAndPendingEmails() {
        capExceeded = true;
        var service = service();
        // Novo, já liberada (bia) e já pendente: nenhum lança, nenhum é guardado.
        // No controlador isso é o mesmo 202 {"status":"received"} para os três.
        for (String email : List.of("novo@exemplo.com", "bia@exemplo.com", "pendente@exemplo.com")) {
            assertThatCode(() -> service.request("Pessoa", email, "Quero entrar.", ""))
                    .as(email).doesNotThrowAnyException();
        }
        assertThat(added).isEmpty();
        assertThat(consumed).as("o teto é consumido antes das ramificações").isEqualTo(3);
    }

    @Test
    void allowedAndPendingEmailsAlsoConsumeTheDailyCap() {
        var service = service();
        service.request("Bia", "bia@exemplo.com", "oi", "");
        service.request("Outra", "pendente@exemplo.com", "de novo", "");
        assertThat(consumed).isEqualTo(2);
        assertThat(added).isEmpty();
    }

    @Test
    void honeypotStaysSilentAndStoresNothing() {
        capExceeded = true;
        assertThatCode(() -> service().request("Robô", "robo@exemplo.com", "spam", "http://spam.example"))
                .doesNotThrowAnyException();
        assertThat(added).isEmpty();
        assertThat(consumed).as("robô não queima o teto de quem pede de verdade").isZero();
    }

    @Test
    void newRequestWithinCapIsStored() {
        service().request("Novo", "novo@exemplo.com", "Quero entrar.", "");
        assertThat(added).containsExactly("novo@exemplo.com");
        assertThat(consumed).isEqualTo(1);
    }

    private AccessRequestService service() {
        RateLimiter limiter = (name, limit, window) -> {
            consumed++;
            if (capExceeded) {
                throw new RateLimitExceededException();
            }
        };
        return new AccessRequestService(
                new AccessPolicy(List.of("ana@exemplo.com"), allowedEmails()),
                requests(), allowedEmails(), users(),
                new NotificationCenterService(history()), limiter, new br.com.radar.notification.domain.EmailSender() {
                    @Override
                    public boolean isConfigured() {
                        return false;
                    }

                    @Override
                    public void send(br.com.radar.notification.domain.Email email) {}
                }, new br.com.radar.shared.config.AppProperties("http://localhost:5173",
                        java.util.Base64.getEncoder().encodeToString(new byte[32]), java.util.List.of(), 450, false));
    }

    private AccessRequestRepository requests() {
        return new AccessRequestRepository() {
            @Override
            public boolean hasPending(String email) {
                return pending.contains(email);
            }

            @Override
            public boolean wasRejectedSince(String email, Instant since) {
                return false;
            }

            @Override
            public int countPending() {
                return pending.size();
            }

            @Override
            public boolean add(String name, String email, String reason) {
                added.add(email);
                return pending.add(email);
            }

            @Override
            public List<AccessRequest> findPending(int limit) {
                return List.of();
            }

            @Override
            public Optional<AccessRequest> findPendingById(UUID id) {
                return Optional.empty();
            }

            @Override
            public boolean decide(UUID id, boolean approved) {
                return false;
            }
        };
    }

    private static AllowedEmailRepository allowedEmails() {
        return new AllowedEmailRepository() {
            @Override
            public boolean contains(String email) {
                return "bia@exemplo.com".equals(email);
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

    private static UserRepository users() {
        return new UserRepository() {
            @Override
            public User findOrCreate(String email, String name) {
                throw new UnsupportedOperationException();
            }

            @Override
            public Optional<User> findById(UUID id) {
                return Optional.empty();
            }

            @Override
            public Optional<User> findByEmail(String email) {
                return Optional.empty();
            }

            @Override
            public Optional<User> findByUnsubscribeToken(UUID token) {
                return Optional.empty();
            }

            @Override
            public List<User> findDigestSubscribers() {
                return List.of();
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

    private static NotificationHistoryRepository history() {
        return new NotificationHistoryRepository() {
            @Override
            public void save(UUID userId, UserNotification notification) {}

            @Override
            public List<UserNotification> findByUser(UUID userId, int limit) {
                return List.of();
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
}
