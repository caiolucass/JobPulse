package br.com.radar.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.radar.identity.domain.AdminPolicy;
import br.com.radar.identity.domain.PersonalCredential;
import br.com.radar.identity.domain.PersonalCredentialRepository;
import br.com.radar.identity.domain.SignIn;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.notification.domain.Email;
import br.com.radar.notification.domain.EmailSender;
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

/** Conta pessoal: e-mail confirmado entra direto, sem lista de liberação (spec 038). */
class PersonalAccountServiceTest {

    private final Map<String, PersonalCredential> credentials = new HashMap<>();
    private final Map<String, PersonalCredentialRepository.StoredCode> codes = new HashMap<>();
    private final List<Email> sent = new ArrayList<>();
    private RateLimiterShim limiter;
    private boolean saveCodeRefuses;

    @Test
    void anyEmailRegistersVerifiesAndSignsIn() {
        var service = service();
        service.register("Bia", "bia@exemplo.com", "senha-bem-longa", "");
        assertThat(sent).hasSize(1);
        User user = service.verify("bia@exemplo.com", codeFromEmail(), "senha-bem-longa");
        assertThat(user.email()).isEqualTo("bia@exemplo.com");
        assertThat(service.login("bia@exemplo.com", "senha-bem-longa").email()).isEqualTo("bia@exemplo.com");
    }

    @Test
    void brandNewEmailVerifiesAndSignsInWithoutApproval() {
        var service = service();
        service.register("Novo", "novo@exemplo.com", "senha-bem-longa", "");
        User user = service.verify("novo@exemplo.com", codeFromEmail(), "senha-bem-longa");
        assertThat(user.email()).isEqualTo("novo@exemplo.com");
        assertThat(service.login("novo@exemplo.com", "senha-bem-longa").email()).isEqualTo("novo@exemplo.com");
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
        var policy = new AdminPolicy("ana@exemplo.com", List.of());
        limiter = new RateLimiterShim();
        var accounts = new AccountService(users(), policy, event -> {}, credentialRepository());
        var properties = new br.com.radar.shared.config.AppProperties("http://localhost:5173",
                dataKey, java.util.List.of(), 450, false);
        return new PersonalAccountService(credentialRepository(), accounts, users(), sender, limiter,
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

}
