package br.com.radar.identity.application;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.PersonalCredential;
import br.com.radar.identity.domain.PersonalCredentialRepository;
import br.com.radar.identity.domain.PersonalCredentialRepository.StoredCode;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.notification.domain.Email;
import br.com.radar.notification.domain.EmailDeliveryException;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.shared.config.AppProperties;
import br.com.radar.shared.security.RateLimitExceededException;
import br.com.radar.shared.security.RateLimiter;
import br.com.radar.shared.web.ApiException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Conta pessoal (e-mail + senha), ao lado de Google/GitHub.
 *
 * <p>Cadastrar não libera: confirmar o e-mail por código prova que a caixa é da pessoa; entrar continua
 * exigindo o e-mail liberado pelo administrador. Quem confirma sem estar liberado vira pedido de acesso.
 * A senha do cadastro só vale depois da confirmação e fica amarrada ao código. Confirmar exige o código
 * e a senha daquele cadastro: recadastrar com o e-mail alheio troca a senha pendente, mas quem recebe o
 * código não confirma com a própria senha e a conta não nasce com a senha de quem recadastrou
 * (pré-hijacking). Cadastro, reenvio e recuperação respondem sempre igual e o e-mail sai fora do pedido,
 * para o tempo de resposta não enumerar quem já tem conta.
 */
@Service
public class PersonalAccountService {

    public static final String PROVIDER = "pessoal";
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final int MAX_NAME = 80;
    private static final int MAX_EMAIL = 254;
    private static final int MIN_PASSWORD = 10;
    private static final int MAX_PASSWORD_BYTES = 72;
    private static final Duration CODE_VALIDITY = Duration.ofMinutes(15);
    private static final Duration CODE_RESEND_WAIT = Duration.ofSeconds(60);
    private static final int MAX_CODE_ATTEMPTS = 5;
    private static final int CODES_PER_DAY = 5;
    private static final int FAILED_LOGINS_PER_HOUR = 20;

    private final PersonalCredentialRepository credentials;
    private final AccountService accounts;
    private final AccessRequestService accessRequests;
    private final UserRepository users;
    private final EmailSender emailSender;
    private final RateLimiter rateLimiter;
    private final Executor emailDispatch;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    private final SecureRandom random = new SecureRandom();
    private final SecretKeySpec codeKey;
    /** Hash descartável: conferir senha de e-mail sem conta leva o mesmo tempo. */
    private final String dummyHash = passwords.encode("conta-inexistente-descartavel");

    @Autowired
    PersonalAccountService(PersonalCredentialRepository credentials, AccountService accounts,
            AccessRequestService accessRequests, UserRepository users, EmailSender emailSender,
            RateLimiter rateLimiter, AppProperties properties) {
        this(credentials, accounts, accessRequests, users, emailSender, rateLimiter, properties,
                Executors.newVirtualThreadPerTaskExecutor());
    }

    PersonalAccountService(PersonalCredentialRepository credentials, AccountService accounts,
            AccessRequestService accessRequests, UserRepository users, EmailSender emailSender,
            RateLimiter rateLimiter, AppProperties properties, Executor emailDispatch) {
        this.credentials = credentials;
        this.accounts = accounts;
        this.accessRequests = accessRequests;
        this.users = users;
        this.emailSender = emailSender;
        this.rateLimiter = rateLimiter;
        this.emailDispatch = emailDispatch;
        this.codeKey = deriveCodeKey(properties.dataKey());
    }

    public boolean isAvailable() {
        return emailSender.isConfigured();
    }

    /** Resposta sempre a mesma: conta nova, já existente ou campo armadilha recebem o mesmo "código a caminho". */
    public void register(String rawName, String rawEmail, String password, String honeypot) {
        requireEmailConfigured();
        if (honeypot != null && !honeypot.isBlank()) {
            return;
        }
        String name = clean(rawName);
        String email = validEmail(rawEmail);
        validPassword(password);
        if (name.isEmpty() || name.length() > MAX_NAME) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_registration");
        }
        var existing = credentials.findByEmail(email);
        if (existing.isPresent() && existing.get().verified()) {
            // Mesmo trabalho (um BCrypt) dos outros caminhos; o e-mail sai fora do pedido (sendCode).
            passwords.encode(password);
            return;
        }
        if (existing.isEmpty()) {
            credentials.create(email, name, dummyHash);
        }
        sendCode(email, "register", "Confirme seu e-mail no JobPulse", name, passwords.encode(password));
    }

    /** Reenvia o código do cadastro ou da recuperação, com a mesma resposta genérica. */
    public void resend(String rawEmail, String purpose) {
        requireEmailConfigured();
        String email = AccessPolicy.normalize(rawEmail);
        if (email.length() > MAX_EMAIL || !EMAIL.matcher(email).matches()) {
            return;
        }
        var existing = credentials.findByEmail(email);
        if ("register".equals(purpose) && existing.isPresent() && !existing.get().verified()) {
            // Reenvio preserva nome/senha pendentes do cadastro (coalesce no repositório).
            sendCode(email, "register", "Confirme seu e-mail no JobPulse", null, null);
        } else if ("reset".equals(purpose) && existing.isPresent()) {
            sendCode(email, "reset", "Troque sua senha do JobPulse", null, null);
        }
    }

    /**
     * Confirma o cadastro com código + senha do cadastro. Liberado entra; não liberado vira pedido.
     *
     * <p>Exigir a senha fecha o pré-hijacking: se outra pessoa recadastrou o e-mail e trocou a senha
     * pendente, o código novo chega à dona da caixa, mas a senha dela não confere com a pendente e nada
     * é confirmado — ela cadastra de novo e confirma com a própria senha. Sem senha pendente (reenvio
     * sem cadastro), também não confirma: a credencial ainda guarda só o hash descartável.
     */
    public User verify(String rawEmail, String code, String password) {
        String email = validEmail(rawEmail);
        var attempt = credentials.consumeAttempt(email, "register", MAX_CODE_ATTEMPTS, Instant.now());
        if (attempt.isEmpty()) {
            passwords.matches(password == null ? "" : password, dummyHash);
            throw invalidCodeOrPassword();
        }
        StoredCode stored = attempt.get();
        boolean codeOk = codeMatches(email, "register", code, stored);
        String candidate = password == null ? "" : password;
        boolean passwordOk = stored.pendingPasswordHash() != null
                && candidate.getBytes(StandardCharsets.UTF_8).length <= MAX_PASSWORD_BYTES
                && passwords.matches(candidate, stored.pendingPasswordHash());
        if (stored.pendingPasswordHash() == null) {
            passwords.matches(candidate, dummyHash);
        }
        var existing = credentials.findByEmail(email);
        if (!codeOk || !passwordOk || existing.map(PersonalCredential::verified).orElse(false)
                || !credentials.claimCode(email, "register", stored.codeHash())) {
            throw invalidCodeOrPassword();
        }
        String name = stored.pendingName() == null
                ? existing.map(PersonalCredential::name).orElse("")
                : stored.pendingName();
        credentials.applyVerified(email, name, stored.pendingPasswordHash(), Instant.now());
        var credential = credentials.findByEmail(email).orElseThrow(PersonalAccountService::invalidCode);
        return signInOrRequestAccess(credential);
    }

    public User login(String rawEmail, String password) {
        String email = AccessPolicy.normalize(rawEmail);
        String candidate = password == null ? "" : password;
        if (email.length() > MAX_EMAIL || candidate.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            passwords.matches(candidate, dummyHash);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "invalid_credentials");
        }
        String limitKey = "personal-login:" + fingerprint(email);
        try {
            rateLimiter.consume(limitKey, FAILED_LOGINS_PER_HOUR, Duration.ofHours(1));
        } catch (RateLimitExceededException e) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "too_many_attempts");
        }
        var credential = credentials.findByEmail(email);
        String hash = credential.map(PersonalCredential::passwordHash).orElse(dummyHash);
        boolean matches = passwords.matches(candidate, hash)
                && credential.isPresent() && credential.get().verified();
        if (!matches) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "invalid_credentials");
        }
        rateLimiter.refund(limitKey);
        return signInOrRequestAccess(credential.get());
    }

    /** Resposta sempre a mesma, exista a conta ou não. */
    public void requestReset(String rawEmail, String honeypot) {
        requireEmailConfigured();
        if (honeypot != null && !honeypot.isBlank()) {
            return;
        }
        String email = AccessPolicy.normalize(rawEmail);
        if (email.length() > MAX_EMAIL || !EMAIL.matcher(email).matches()) {
            return;
        }
        // Sem trabalho descartável: o e-mail sai fora do pedido, então conta e não-conta levam o mesmo
        // tempo (um BCrypt aqui inverteria o oráculo, deixando a não-conta mais lenta).
        if (credentials.findByEmail(email).isPresent()) {
            sendCode(email, "reset", "Troque sua senha do JobPulse", null, null);
        }
    }

    public User reset(String rawEmail, String code, String newPassword) {
        String email = validEmail(rawEmail);
        validPassword(newPassword);
        checkCode(email, "reset", code);
        credentials.changePassword(email, passwords.encode(newPassword), Instant.now());
        users.findByEmail(email).ifPresent(user -> users.invalidateSessions(user.id(), Instant.now()));
        var credential = credentials.findByEmail(email).orElseThrow(PersonalAccountService::invalidCode);
        return signInOrRequestAccess(credential);
    }

    public String displayName(String email) {
        return credentials.findByEmail(AccessPolicy.normalize(email)).map(PersonalCredential::name).orElse("");
    }

    private User signInOrRequestAccess(PersonalCredential credential) {
        return accounts.signIn(credential.email(), credential.name()).orElseGet(() -> {
            accessRequests.requestFromVerifiedAccount(credential.name(), credential.email());
            throw new ApiException(HttpStatus.FORBIDDEN, "not_allowed");
        });
    }

    private void requireEmailConfigured() {
        if (!emailSender.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "email_not_configured");
        }
    }

    private void sendCode(String email, String purpose, String subject, String pendingName, String pendingHash) {
        // Cota antes de gravar: estourada, o código anterior continua válido e a senha pendente não é
        // trocada. Gravar antes deixava qualquer um invalidar o código da vítima sem gastar cota.
        String quotaKey = "auth-codes:" + fingerprint(email) + ":" + LocalDate.now(ZoneOffset.UTC);
        try {
            rateLimiter.consume(quotaKey, CODES_PER_DAY, Duration.ofDays(1));
        } catch (RateLimitExceededException e) {
            return;
        }
        String code = "%06d".formatted(random.nextInt(1_000_000));
        Instant now = Instant.now();
        boolean saved = credentials.saveCode(email, purpose, hash(email, purpose, code),
                now.plus(CODE_VALIDITY), now.minus(CODE_RESEND_WAIT), pendingName, pendingHash);
        if (!saved) {
            // Espera de reenvio: nenhum código saiu, então a cota volta.
            rateLimiter.refund(quotaKey);
            return;
        }
        String action = "reset".equals(purpose) ? "trocar sua senha" : "confirmar seu cadastro";
        String text = "Seu código do JobPulse para " + action + " é " + code + ". Ele vale por 15 minutos.\n"
                + "Não compartilhe o código. Se você não pediu, ignore este e-mail: ninguém entra sem ele.";
        Email message = new Email(email, subject, "<p>" + text.replace("\n", "<br>") + "</p>", text, "",
                Optional.empty());
        // Fora do pedido: a latência do provedor não pode dizer se o e-mail tem conta. O código já está
        // gravado; se o envio se perder, o reenvio resolve.
        emailDispatch.execute(() -> {
            try {
                emailSender.send(message);
            } catch (EmailDeliveryException e) {
                // Falha do provedor não pode virar oráculo de quem tem conta: a resposta segue genérica.
            }
        });
    }

    private StoredCode checkCode(String email, String purpose, String code) {
        StoredCode stored = consumeAttempt(email, purpose);
        if (!codeMatches(email, purpose, code, stored) || !credentials.claimCode(email, purpose, stored.codeHash())) {
            throw invalidCode();
        }
        return stored;
    }

    private StoredCode consumeAttempt(String email, String purpose) {
        return credentials.consumeAttempt(email, purpose, MAX_CODE_ATTEMPTS, Instant.now())
                .orElseThrow(PersonalAccountService::invalidCode);
    }

    private boolean codeMatches(String email, String purpose, String code, StoredCode stored) {
        String candidate = hash(email, purpose, code == null ? "" : code.strip());
        return MessageDigest.isEqual(stored.codeHash().getBytes(StandardCharsets.UTF_8),
                candidate.getBytes(StandardCharsets.UTF_8));
    }

    private String hash(String email, String purpose, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(codeKey);
            return HexFormat.of().formatHex(mac.doFinal(
                    (email + ":" + purpose + ":" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String fingerprint(String email) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(email.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /**
     * Subchave do código derivada da DATA_KEY, sem reserva: chave ausente, curta ou zerada é chave
     * conhecida, e quem lesse o banco testaria os 6 dígitos fora daqui. Sem chave válida não sobe.
     */
    private static SecretKeySpec deriveCodeKey(String dataKey) {
        byte[] decoded;
        try {
            decoded = Base64.getDecoder().decode(dataKey == null ? "" : dataKey.strip());
        } catch (IllegalArgumentException e) {
            decoded = new byte[0];
        }
        boolean zeroed = true;
        for (byte value : decoded) {
            zeroed &= value == 0;
        }
        if (decoded.length != 32 || zeroed) {
            throw new IllegalStateException(
                    "DATA_KEY precisa ter 32 bytes em base64. Gere com: openssl rand -base64 32");
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(decoded, "HmacSHA256"));
            return new SecretKeySpec(mac.doFinal("radar:auth-code:v1".getBytes(StandardCharsets.UTF_8)), "HmacSHA256");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static ApiException invalidCodeOrPassword() {
        return new ApiException(HttpStatus.BAD_REQUEST, "invalid_code_or_password");
    }

    private static ApiException invalidCode() {
        return new ApiException(HttpStatus.BAD_REQUEST, "invalid_code");
    }

    private static String validEmail(String rawEmail) {
        String email = AccessPolicy.normalize(rawEmail);
        if (email.length() > MAX_EMAIL || !EMAIL.matcher(email).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_registration");
        }
        return email;
    }

    private static void validPassword(String password) {
        if (password == null || password.length() < MIN_PASSWORD
                || password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "weak_password");
        }
    }

    private static String clean(String text) {
        return text == null ? "" : text.replaceAll("[\\p{Cc}\\p{Cf}]", " ").replaceAll("\\s+", " ").strip();
    }
}
