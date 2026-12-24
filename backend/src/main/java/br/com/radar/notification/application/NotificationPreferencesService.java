package br.com.radar.notification.application;

import br.com.radar.identity.domain.User;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.notification.domain.NotificationPreferences;
import br.com.radar.notification.domain.NotificationPreferencesRepository;
import br.com.radar.notification.domain.PushMessage;
import br.com.radar.shared.web.ApiException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/** Tipos de aviso e horário do resumo, e o aviso de currículo pronto. */
@Service
public class NotificationPreferencesService {

    private final NotificationPreferencesRepository preferences;
    private final PushService push;
    private final EmailComposer composer;
    private final EmailSender emailSender;
    private final NotificationCenterService center;

    NotificationPreferencesService(NotificationPreferencesRepository preferences, PushService push, EmailComposer composer,
            EmailSender emailSender, NotificationCenterService center) {
        this.preferences = preferences;
        this.push = push;
        this.composer = composer;
        this.emailSender = emailSender;
        this.center = center;
    }

    public List<UUID> userIds() {
        return preferences.findUserIds();
    }

    public NotificationPreferences get(UUID userId) {
        return preferences.findByUser(userId).orElseGet(NotificationPreferences::defaults);
    }

    /** A escolha da pessoa, validada: hora do dia e fuso conhecido. O resto fica como estava. */
    public NotificationPreferences update(UUID userId, boolean matchedJobs, boolean resumeReady, boolean dailySummary,
            int digestHour, String timezone) {
        if (digestHour < 0 || digestHour > 23 || !isKnownZone(timezone)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_request");
        }
        NotificationPreferences updated = new NotificationPreferences(matchedJobs, resumeReady, dailySummary, digestHour,
                timezone, get(userId).lastDigestOn());
        preferences.save(userId, updated);
        return updated;
    }

    public void markDigestDone(UUID userId, LocalDate date) {
        preferences.save(userId, get(userId).withLastDigestOn(date));
    }

    /**
     * Currículo ficou pronto: avisa nos canais ligados, se a pessoa ligou esse
     * tipo. O texto é nosso; do app só vem qual vaga, para abrir no lugar certo.
     */
    public void notifyResumeReady(User user, String jobId) {
        if (!get(user.id()).resumeReady()) {
            return;
        }
        String route = jobId != null && jobId.matches("[A-Za-z0-9-]{1,80}") ? "vaga-" + jobId : "avisos";
        String title = "Currículo pronto";
        String body = "Seu currículo para a vaga ficou pronto para revisar.";
        center.record(user.id(), title, body, route);
        try {
            push.sendToAll(user.id(), new PushMessage(title, body, route));
        } catch (RuntimeException e) {
            // Sem aparelho ligado, o aviso continua na central; o e-mail ainda pode sair.
        }
        if (user.digest().active() && emailSender.isConfigured()) {
            try {
                emailSender.send(composer.resumeReady(user));
            } catch (RuntimeException e) {
                // E-mail fora do ar não derruba o aviso: central e push já valeram.
            }
        }
    }

    private static boolean isKnownZone(String timezone) {
        return timezone != null && ZoneId.getAvailableZoneIds().contains(timezone);
    }
}
