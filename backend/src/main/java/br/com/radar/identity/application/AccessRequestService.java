package br.com.radar.identity.application;

import br.com.radar.identity.application.AccessService.Entry;
import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.AccessRequest;
import br.com.radar.identity.domain.AccessRequestRepository;
import br.com.radar.identity.domain.AllowedEmailRepository;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import br.com.radar.notification.application.NotificationCenterService;
import br.com.radar.notification.domain.Email;
import br.com.radar.notification.domain.EmailDeliveryException;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.shared.config.AppProperties;
import br.com.radar.shared.security.RateLimitExceededException;
import br.com.radar.shared.security.RateLimiter;
import br.com.radar.shared.web.ApiException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Pedidos de acesso de quem ainda não foi liberado.
 *
 * <p>Pedir não libera nada e a resposta é sempre a mesma: e-mail novo, já liberado, já pendente, recusado há
 * pouco ou campo armadilha preenchido recebem o mesmo "recebido". Nada aqui enumera quem já tem acesso.
 */
@Service
public class AccessRequestService {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final int MAX_NAME = 80;
    private static final int MAX_EMAIL = 254;
    private static final int MAX_REASON = 280;
    private static final int MAX_PENDING = 100;
    private static final int NEW_PER_DAY = 50;
    private static final Duration REJECTED_WAIT = Duration.ofDays(30);

    private final AccessPolicy accessPolicy;
    private final AccessRequestRepository requests;
    private final AllowedEmailRepository stored;
    private final UserRepository users;
    private final NotificationCenterService center;
    private final RateLimiter rateLimiter;
    private final EmailSender emailSender;
    private final String appUrl;

    AccessRequestService(AccessPolicy accessPolicy, AccessRequestRepository requests, AllowedEmailRepository stored,
            UserRepository users, NotificationCenterService center, RateLimiter rateLimiter, EmailSender emailSender,
            AppProperties properties) {
        this.accessPolicy = accessPolicy;
        this.requests = requests;
        this.stored = stored;
        this.users = users;
        this.center = center;
        this.rateLimiter = rateLimiter;
        this.emailSender = emailSender;
        this.appUrl = properties.url();
    }

    /** Cadastro pessoal já confirmou o e-mail: pedido repetido não queima a cota global. */
    public void requestFromVerifiedAccount(String name, String email) {
        if (accessPolicy.allows(email) || requests.hasPending(email)
                || requests.wasRejectedSince(email, Instant.now().minus(REJECTED_WAIT))) {
            return;
        }
        request(name, email, "Cadastro com conta pessoal no JobPulse.", "");
    }

    /** O campo armadilha só robô preenche: a resposta é a mesma e nada é guardado. */
    public void request(String rawName, String rawEmail, String rawReason, String honeypot) {
        if (honeypot != null && !honeypot.isBlank()) {
            return;
        }
        String name = clean(rawName);
        String email = AccessPolicy.normalize(rawEmail);
        String reason = clean(rawReason);
        if (name.isEmpty() || name.length() > MAX_NAME || reason.isEmpty() || reason.length() > MAX_REASON
                || email.length() > MAX_EMAIL || !EMAIL.matcher(email).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_access_request");
        }
        // O teto diário é consumido antes de qualquer ramificação e estourar o teto
        // responde igualzinho (202, nada guardado). Se só pedido novo consumisse, quem
        // enche o teto distinguia e-mail já liberado/pendente (202) de e-mail novo
        // (429) e enumerava quem já tem acesso.
        try {
            rateLimiter.consume("access-requests:" + LocalDate.now(ZoneOffset.UTC), NEW_PER_DAY, Duration.ofDays(1));
        } catch (RateLimitExceededException e) {
            return;
        }
        if (accessPolicy.allows(email) || requests.hasPending(email)
                || requests.wasRejectedSince(email, Instant.now().minus(REJECTED_WAIT))
                || requests.countPending() >= MAX_PENDING) {
            return;
        }
        if (requests.add(name, email, reason)) {
            tellOwner(name, email);
        }
    }

    public List<AccessRequest> pending(User requester) {
        requireAdmin(requester);
        return requests.findPending(MAX_PENDING);
    }

    @Transactional
    public Entry approve(User requester, UUID id) {
        requireAdmin(requester);
        AccessRequest request = pendingOrThrow(id);
        if (!requests.decide(id, true)) {
            throw notFound();
        }
        if (!accessPolicy.isBootstrap(request.email())) {
            stored.add(request.email(), requester.email());
        }
        tellApproved(request.email());
        return new Entry(request.email(), !accessPolicy.isBootstrap(request.email()),
                accessPolicy.isOwner(request.email()));
    }

    @Transactional
    public void reject(User requester, UUID id) {
        requireAdmin(requester);
        pendingOrThrow(id);
        if (!requests.decide(id, false)) {
            throw notFound();
        }
    }

    private AccessRequest pendingOrThrow(UUID id) {
        return requests.findPendingById(id).orElseThrow(AccessRequestService::notFound);
    }

    private static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "access_request_not_found");
    }

    private void requireAdmin(User requester) {
        if (!accessPolicy.isAdmin(requester.email())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "access_forbidden");
        }
    }

    /** Aviso na central do dono. Sem conta do dono ainda, o pedido só espera no painel. */
    private void tellOwner(String name, String email) {
        accessPolicy.owner()
                .flatMap(users::findByEmail)
                .ifPresent(owner -> center.record(owner.id(), "Pedido de acesso novo",
                        name + " (" + email + ") pediu para entrar. Veja em Ajustes → Quem pode entrar.", "ajustes"));
    }

    /** Quem foi liberado fica sabendo: sem aviso, a pessoa aprovada nunca volta. */
    private void tellApproved(String email) {
        if (!emailSender.isConfigured()) {
            return;
        }
        String text = "Seu acesso ao JobPulse foi liberado. Entre com este e-mail em " + appUrl + " "
                + "e comece a ver suas vagas.";
        try {
            emailSender.send(new Email(email, "Seu acesso ao JobPulse foi liberado",
                    "<p>" + text + "</p>", text, "", Optional.empty()));
        } catch (EmailDeliveryException e) {
            // Aprovação já vale; e-mail que falha não desfaz a liberação.
        }
    }

    private static String clean(String text) {
        return text == null ? "" : text.replaceAll("[\\p{Cc}\\p{Cf}]", " ").replaceAll("\\s+", " ").strip();
    }
}
