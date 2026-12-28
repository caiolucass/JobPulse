package br.com.radar.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.AccessRequest;
import br.com.radar.identity.domain.AccessRequestRepository;
import br.com.radar.identity.domain.AllowedEmail;
import br.com.radar.identity.domain.AllowedEmailRepository;
import br.com.radar.identity.domain.PersonalCredential;
import br.com.radar.identity.domain.PersonalCredentialRepository;
import br.com.radar.identity.domain.SignIn;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.notification.application.NotificationCenterService;
import br.com.radar.notification.domain.Email;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.notification.domain.NotificationHistoryRepository;
import br.com.radar.notification.domain.UserNotification;
import br.com.radar.shared.web.ApiException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/** Conta pessoal: confirmar o e-mail não libera; liberar continua sendo do administrador. */
class PersonalAccountServiceTest {

    private final Map<String, PersonalCredential> credentials = new HashMap<>();
    private final Map<String, PersonalCredentialRepository.StoredCode> codes = new HashMap<>();
    private final List<Email> sent = new ArrayList<>();
    private final List<String> accessRequests = new ArrayList<>();
    private RateLimiterShim limiter;
    private boolean saveCodeRefuses;

    @Test
    void allowedEmailRegistersVerifiesAndSignsIn() {
        var service = service();
        service.register("Bia", "bia@exemplo.com", "senha-bem-longa", "");
        assertThat(sent).hasSize(1);
        User user = service.verify("bia@exemplo.com", codeFromEmail(), "senha-bem-longa");
        assertThat(user.email()).isEqualTo("bia@exemplo.com");
        assertThat(service.login("bia@exemplo.com", "senha-bem-longa").email()).isEqualTo("bia@exemplo.com");
    }

    @Test
    void unallowedEmailVerifiesButBecomesAccessRequest() {
        var service = service();
        service.register("Novo", "novo@exemplo.com", "senha-bem-longa", "");
        assertThatThrownBy(() -> service.verify("novo@exemplo.com", codeFromEmail(), "senha-bem-longa"))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).code()).isEqualTo("not_allowed");
        assertThat(accessRequests).containsExactly("novo@exemplo.com");
    }

    @Test
    void wrongPasswordAndUnknownEmailFailTheSameWay() {
        var service = service();
        service.register("Bia", "bia@exemplo.com", "senha-bem-longa", "");
        service.verify("bia@exemplo.com", codeFromEmail(), "senha-bem-longa");
        for (String email : List.of("bia@exemplo.com", "ninguem@exemplo.com")) {
            assertThatThrownBy(() -> service.login(email, "senha-errada-123"))
                    .isInstanceOf(ApiException.class)
                    .extracting(e -> ((ApiException) e).code()).isEqualTo("invalid_credentials");
        }
    }

    @Test
    void registeringVerifiedEmailAgainDoesNotChangePassword() {
        var service = service();
        service.register("Bia", "bia@exemplo.com", "senha-bem-longa", "");
        service.verify("bia@exemplo.com", codeFromEmail(), "senha-bem-longa");
        int emailsBefore = sent.size();
        service.register("Outra", "bia@exemplo.com", "outra-senha-longa", "");
        assertThat(sent).hasSize(emailsBefore);
        assertThat(service.login("bia@exemplo.com", "senha-bem-longa")).isNotNull();
    }

    @Test
    void weakPasswordIsRefused() {
        assertThatThrownBy(() -> service().register("Bia", "bia@exemplo.com", "curta", ""))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).code()).isEqualTo("weak_password");
    }

    @Test
    void reregisteringDoesNotHijackThePendingAccount() {
        var service = service();
        service.register("Bia", "bia@exemplo.com", "senha-da-vitima-1", "");
        String victimCode = codeFromEmail();
        // Atacante recadastra o e-mail da vítima: troca a senha pendente e o código novo vai para ela.
        service.register("Atacante", "bia@exemplo.com", "senha-do-atacante", "");
        String attackerCode = codeFromEmail();
        assertThatThrownBy(() -> service.verify("bia@exemplo.com", victimCode, "senha-da-vitima-1"))
                .isInstanceOf(ApiException.class);
        // A vítima, com o código novo e a própria senha, não confirma a senha do atacante.
        assertThatThrownBy(() -> service.verify("bia@exemplo.com", attackerCode, "senha-da-vitima-1"))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).code()).isEqualTo("invalid_code_or_password");
        assertThatThrownBy(() -> service.login("bia@exemplo.com", "senha-do-atacante"))
                .isInstanceOf(ApiException.class);
        // Cadastrando de novo, ela confirma com a própria senha e a do atacante não entra.
        service.register("Bia", "bia@exemplo.com", "senha-da-vitima-1", "");
        service.verify("bia@exemplo.com", codeFromEmail(), "senha-da-vitima-1");
        assertThat(service.login("bia@exemplo.com", "senha-da-vitima-1")).isNotNull();
        assertThatThrownBy(() -> service.login("bia@exemplo.com", "senha-do-atacante"))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void wrongPasswordAtVerifyDoesNotBurnTheCode() {
        var service = service();
        service.register("Bia", "bia@exemplo.com", "senha-bem-longa", "");
        String code = codeFromEmail();
        assertThatThrownBy(() -> service.verify("bia@exemplo.com", code, "senha-errada-123"))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).code()).isEqualTo("invalid_code_or_password");
        assertThat(service.verify("bia@exemplo.com", code, "senha-bem-longa")).isNotNull();
    }

    @Test
    void exhaustedCodeQuotaDoesNotInvalidateThePreviousCode() {
        var service = service();
        for (int i = 0; i < 5; i++) {
            service.register("Bia", "bia@exemplo.com", "senha-bem-longa", "");
        }
        String validCode = codeFromEmail();
        // Sexto cadastro estoura a cota do dia: nada é gravado, o código válido continua o anterior.
        service.register("Atacante", "bia@exemplo.com", "senha-do-atacante", "");
        assertThat(sent).hasSize(5);
        assertThat(service.verify("bia@exemplo.com", validCode, "senha-bem-longa")).isNotNull();
    }

    @Test
    void resendWaitRefundsTheCodeQuota() {
        var service = service();
        service.register("Bia", "bia@exemplo.com", "senha-bem-longa", "");
        saveCodeRefuses = true;
        service.resend("bia@exemplo.com", "register");
        assertThat(sent).hasSize(1);
        assertThat(limiter.refunded).hasSize(1);
    }

    @Test
    void registerDoesNotWaitForTheEmailProvider() throws Exception {
        var release = new java.util.concurrent.CountDownLatch(1);
        EmailSender blocking = new EmailSender() {
            @Override
            public boolean isConfigured() {
                return true;
            }

            @Override
            public void send(Email email) {
                try {
                    release.await(5, java.util.concurrent.TimeUnit.SECONDS);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
                sent.add(email);
            }
        };
        try (var executor = java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()) {
            var service = service(blocking, executor, DATA_KEY);
            // Se o envio fosse no pedido, o cadastro travaria no provedor e o tempo diria quem tem conta.
            service.register("Bia", "bia@exemplo.com", "senha-bem-longa", "");
            assertThat(sent).isEmpty();
            release.countDown();
            executor.close();
            assertThat(sent).hasSize(1);
        }
    }

    @Test
    void missingOrZeroedDataKeyIsRefused() {
        for (String key : List.of("", "não-é-base64!!",
                java.util.Base64.getEncoder().encodeToString(new byte[32]),
                java.util.Base64.getEncoder().encodeToString(new byte[16]))) {
            assertThatThrownBy(() -> service(senderStub(), Runnable::run, key))
                    .isInstanceOf(IllegalStateException.class);
        }
    }

    @Test
    void resetChangesPassword() {
        var service = service();
        service.register("Bia", "bia@exemplo.com", "senha-bem-longa", "");
        service.verify("bia@exemplo.com", codeFromEmail(), "senha-bem-longa");
        service.requestReset("bia@exemplo.com", "");
        service.reset("bia@exemplo.com", codeFromEmail(), "nova-senha-longa");
        assertThat(service.login("bia@exemplo.com", "nova-senha-longa")).isNotNull();
    }

    private String codeFromEmail() {
        var matcher = Pattern.compile("\\b(\\d{6})\\b").matcher(sent.get(sent.size() - 1).text());
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private static final String DATA_KEY = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    private PersonalAccountService service() {
        return service(senderStub(), Runnable::run, DATA_KEY);
    }

    private PersonalAccountService service(EmailSender sender, java.util.concurrent.Executor executor, String dataKey) {
        var policy = new AccessPolicy(List.of("ana@exemplo.com"), allowedEmails());
        limiter = new RateLimiterShim();
        var accounts = new AccountService(users(), policy, event -> {}, credentialRepository());
        var properties = new br.com.radar.shared.config.AppProperties("http://localhost:5173",
                dataKey, java.util.List.of(), 450, false);
        var requests = new AccessRequestService(policy, accessRequestRepository(), allowedEmails(), users(),
                new NotificationCenterService(history()), limiter, sender, properties);
        return new PersonalAccountService(credentialRepository(), accounts, requests, users(), sender, limiter,
                properties, executor);
    }

    private EmailSender senderStub() {
        return new EmailSender() {
            @Override
            public boolean isConfigured() {
                return true;
            }

            @Override
            public void send(Email email) {
                sent.add(email);
            }
        };
    }

    private static final class RateLimiterShim implements br.com.radar.shared.security.RateLimiter {
        private final Map<String, Integer> used = new HashMap<>();
        private final List<String> refunded = new ArrayList<>();

        @Override
        public void consume(String name, int limit, java.time.Duration window) {
            if (used.merge(name, 1, Integer::sum) > limit) {
                throw new br.com.radar.shared.security.RateLimitExceededException();
            }
        }

        @Override
        public void refund(String name) {
            refunded.add(name);
            used.computeIfPresent(name, (key, count) -> Math.max(0, count - 1));
        }
    }

    private PersonalCredentialRepository credentialRepository() {
        return new PersonalCredentialRepository() {
            @Override
            public Optional<PersonalCredential> findByEmail(String email) {
                return Optional.ofNullable(credentials.get(email));
            }

            @Override
            public boolean create(String email, String name, String passwordHash) {
                return credentials.putIfAbsent(email, new PersonalCredential(email, name, passwordHash, null)) == null;
            }

            @Override
            public void applyVerified(String email, String name, String passwordHash, Instant at) {
                credentials.put(email, new PersonalCredential(email, name, passwordHash, at));
            }

            @Override
            public void changePassword(String email, String passwordHash, Instant at) {
                credentials.computeIfPresent(email, (key, old) -> new PersonalCredential(
                        email, old.name(), passwordHash, old.verifiedAt() == null ? at : old.verifiedAt()));
            }

            @Override
            public void delete(String email) {
                credentials.remove(email);
                codes.keySet().removeIf(key -> key.startsWith(email + ":"));
            }

            @Override
            public boolean saveCode(String email, String purpose, String codeHash, Instant expiresAt, Instant notBefore,
                    String pendingName, String pendingPasswordHash) {
                if (saveCodeRefuses) {
                    return false;
                }
                var old = codes.get(email + ":" + purpose);
                codes.put(email + ":" + purpose, new StoredCode(codeHash, expiresAt, 0,
                        pendingName == null && old != null ? old.pendingName() : pendingName,
                        pendingPasswordHash == null && old != null ? old.pendingPasswordHash() : pendingPasswordHash));
                return true;
            }

            @Override
            public Optional<StoredCode> consumeAttempt(String email, String purpose, int maxAttempts, Instant now) {
                var old = codes.get(email + ":" + purpose);
                if (old == null || old.attempts() >= maxAttempts || !old.expiresAt().isAfter(now)) {
                    return Optional.empty();
                }
                var next = new StoredCode(old.codeHash(), old.expiresAt(), old.attempts() + 1,
                        old.pendingName(), old.pendingPasswordHash());
                codes.put(email + ":" + purpose, next);
                return Optional.of(next);
            }

            @Override
            public boolean claimCode(String email, String purpose, String codeHash) {
                var old = codes.get(email + ":" + purpose);
                if (old == null || !old.codeHash().equals(codeHash)) {
                    return false;
                }
                codes.remove(email + ":" + purpose);
                return true;
            }

            @Override
            public void deleteCode(String email, String purpose) {
                codes.remove(email + ":" + purpose);
            }
        };
    }

    private AccessRequestRepository accessRequestRepository() {
        return new AccessRequestRepository() {
            @Override
            public boolean hasPending(String email) {
                return accessRequests.contains(email);
            }

            @Override
            public boolean wasRejectedSince(String email, Instant since) {
                return false;
            }

            @Override
            public int countPending() {
                return accessRequests.size();
            }

            @Override
            public boolean add(String name, String email, String reason) {
                accessRequests.add(email);
                return true;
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
        Map<String, User> byEmail = new HashMap<>();
        return new UserRepository() {
            @Override
            public User findOrCreate(String email, String name) {
                return byEmail.computeIfAbsent(email, key -> new User(UUID.randomUUID(), key, Instant.EPOCH,
                        new User.DigestSubscription(false, Optional.empty(), UUID.randomUUID())));
            }

            @Override
            public Optional<User> findById(UUID id) {
                return byEmail.values().stream().filter(user -> user.id().equals(id)).findFirst();
            }

            @Override
            public Optional<User> findByEmail(String email) {
                return Optional.ofNullable(byEmail.get(email));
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
