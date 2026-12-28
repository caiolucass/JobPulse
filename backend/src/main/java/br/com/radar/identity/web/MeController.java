package br.com.radar.identity.web;

import br.com.radar.assistant.application.AssistantService;
import br.com.radar.identity.application.AccountService;
import br.com.radar.identity.application.PersonalAccountService;
import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.infrastructure.AuthenticatedUser;
import br.com.radar.identity.infrastructure.IdentityProperties;
import br.com.radar.notification.application.NotificationPreferencesService;
import br.com.radar.notification.application.WhatsAppService;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.notification.domain.NotificationPreferences;
import com.fasterxml.jackson.annotation.JsonInclude;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** O que o app precisa saber ao abrir: quem entrou e o que este servidor oferece. */
@RestController
class MeController {

    record Providers(boolean google, boolean github, boolean linkedin, boolean personal) {}

    record Profile(String email, String name, boolean owner, String role) {}

    record Features(boolean email, boolean whatsapp, String assistantModel) {}

    /** Tipos de aviso e horário do resumo, sem o controle interno do dia já rodado. */
    record PreferencesView(boolean matchedJobs, boolean resumeReady, boolean dailySummary, int digestHour, String timezone) {

        static PreferencesView of(NotificationPreferences preferences) {
            return new PreferencesView(preferences.matchedJobs(), preferences.resumeReady(), preferences.dailySummary(),
                    preferences.digestHour(), preferences.timezone());
        }
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Response(Providers providers, Profile user, Boolean digestActive, Features features,
            PreferencesView notificationPreferences) {

        static Response visitor(Providers providers) {
            return new Response(providers, null, null, null, null);
        }
    }

    private final AccountService accounts;
    private final AccessPolicy accessPolicy;
    private final IdentityProperties identity;
    private final EmailSender emailSender;
    private final AssistantService assistant;
    private final NotificationPreferencesService notificationPreferences;
    private final WhatsAppService whatsapp;
    private final PersonalAccountService personal;

    MeController(AccountService accounts, AccessPolicy accessPolicy, IdentityProperties identity, EmailSender emailSender,
            AssistantService assistant, NotificationPreferencesService notificationPreferences, WhatsAppService whatsapp, PersonalAccountService personal) {
        this.accounts = accounts;
        this.accessPolicy = accessPolicy;
        this.identity = identity;
        this.emailSender = emailSender;
        this.assistant = assistant;
        this.notificationPreferences = notificationPreferences;
        this.whatsapp = whatsapp;
        this.personal = personal;
    }

    @GetMapping("/api/me")
    Response me(@AuthenticationPrincipal AuthenticatedUser session) {
        var providers = new Providers(identity.isConfigured("google"), identity.isConfigured("github"),
                identity.isConfigured("linkedin"), personal.isAvailable());
        if (session == null) {
            return Response.visitor(providers);
        }
        return accounts.findActive(session.accountId(), session.signedInAt())
                .map(user -> signedIn(providers, session, user))
                .orElseGet(() -> Response.visitor(providers));
    }

    private Response signedIn(Providers providers, AuthenticatedUser session, User user) {
        var features = new Features(emailSender.isConfigured(), whatsapp.isAvailable(), assistant.model().orElse(null));
        return new Response(providers, new Profile(user.email(), session.displayName(), accessPolicy.isOwner(user.email()),
                        accessPolicy.role(user.email())),
                user.digest().active(), features, PreferencesView.of(notificationPreferences.get(user.id())));
    }
}
