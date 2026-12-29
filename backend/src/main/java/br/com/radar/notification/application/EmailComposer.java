package br.com.radar.notification.application;

import br.com.radar.identity.domain.User;
import br.com.radar.jobs.domain.Job;
import br.com.radar.notification.domain.Email;
import br.com.radar.notification.domain.MatchedJob;
import br.com.radar.shared.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/** Escreve os e-mails. Todo texto de anúncio é escapado antes de virar HTML. */
@Component
class EmailComposer {

    private static final int MAX_JOBS = 15;
    private static final int MAX_SUBJECT = 200;
    private static final String FOOTER = "Você recebe este e-mail porque ligou os avisos no JobPulse.";
    private static final String BUTTON = "display:inline-block;background:#a0f3d0;color:#1b1b1b;font-weight:500;padding:10px 22px;border-radius:999px;text-decoration:none";

    private final String appUrl;

    EmailComposer(AppProperties properties) {
        this.appUrl = properties.url();
    }

    Email test(User user) {
        String message = "É por aqui que chegam as vagas compatíveis com você.";
        return compose(user, "Teste do JobPulse", "<h1 style=\"font-size:22px\">Funcionou</h1><p>" + message + "</p>", "Funcionou. " + message, Optional.empty());
    }

    Email digest(User user, List<MatchedJob> matches) {
        String subject = subject(matches);
        List<MatchedJob> shown = matches.stream().limit(MAX_JOBS).toList();
        return compose(user, subject, digestHtml(matches, shown, subject), digestText(shown, subject), Optional.of(idempotencyKey(user, matches)));
    }

    Email summary(User user) {
        String message = "Seu resumo de hoje está pronto. Abra o JobPulse para ver as novidades.";
        return compose(user, "Resumo de hoje do JobPulse",
                "<h1 style=\"font-size:22px\">Resumo de hoje</h1><p>" + message + "</p>"
                        + "<p><a href=\"" + appUrl + "/\" style=\"" + BUTTON + "\">Abrir o JobPulse</a></p>",
                "Resumo de hoje. " + message + "\n\nVer no app: " + appUrl + "/", Optional.empty());
    }

    Email resumeReady(User user) {
        String message = "Seu currículo para a vaga ficou pronto para revisar no app.";
        return compose(user, "Currículo pronto no JobPulse",
                "<h1 style=\"font-size:22px\">Currículo pronto</h1><p>" + message + "</p>"
                        + "<p><a href=\"" + appUrl + "/\" style=\"" + BUTTON + "\">Revisar no JobPulse</a></p>",
                "Currículo pronto. " + message + "\n\nVer no app: " + appUrl + "/", Optional.empty());
    }

    private Email compose(User user, String subject, String html, String text, Optional<String> idempotencyKey) {
        String unsubscribeUrl = appUrl + "/api/unsubscribe?token=" + user.digest().unsubscribeToken();
        String fullHtml = "<div style=\"font:18px/1.5 Montserrat,Arial,sans-serif;color:#1b1b1b;max-width:600px\">" + html
                + "<p style=\"font-size:13px;color:#6a6a68;margin-top:28px\">" + FOOTER + " <a href=\"" + unsubscribeUrl + "\">Parar de receber</a></p></div>";
        String fullText = text + "\n\n" + FOOTER + "\nParar de receber: " + unsubscribeUrl;
        return new Email(user.email(), singleLine(subject), fullHtml, fullText, unsubscribeUrl, idempotencyKey);
    }

    private String digestHtml(List<MatchedJob> matches, List<MatchedJob> shown, String subject) {
        int hidden = matches.size() - shown.size();
        return "<h1 style=\"font-size:22px;margin:0 0 16px\">" + (matches.size() == 1 ? "Uma vaga compatível com você" : subject) + "</h1>"
                + shown.stream().map(EmailComposer::htmlCard).collect(Collectors.joining())
                + (hidden > 0 ? "<p>E mais " + hidden + " no app.</p>" : "")
                + "<p><a href=\"" + appUrl + "/\" style=\"" + BUTTON + "\">Abrir o JobPulse</a></p>";
    }

    private String digestText(List<MatchedJob> shown, String subject) {
        return subject + "\n\n" + shown.stream().map(EmailComposer::textCard).collect(Collectors.joining("\n\n")) + "\n\nVer no app: " + appUrl + "/";
    }

    private static String subject(List<MatchedJob> matches) {
        Job first = matches.getFirst().job();
        return matches.size() == 1 ? "Vaga compatível: " + first.title() + ", " + first.company() : matches.size() + " vagas compatíveis com você";
    }

    private static String singleLine(String subject) {
        String line = subject.replaceAll("[\\r\\n]+", " ");
        return line.length() > MAX_SUBJECT ? line.substring(0, MAX_SUBJECT) : line;
    }

    private static String htmlCard(MatchedJob match) {
        return "<div style=\"border:1px solid #dddddd;border-radius:5px;padding:14px 16px;margin:0 0 10px\"><a href=\"" + escape(match.job().url())
                + "\" style=\"font-weight:bold;font-size:17px;color:#05603a\">" + escape(match.job().title()) + "</a><br>" + escape(place(match.job()))
                + "<br><span style=\"font-size:14px;color:#6a6a68\">Em comum: " + escape(String.join(", ", match.commonTechnologies())) + "</span></div>";
    }

    private static String textCard(MatchedJob match) {
        return match.job().title() + "\n" + place(match.job()) + "\nEm comum: " + String.join(", ", match.commonTechnologies()) + "\n" + match.job().url();
    }

    private static String place(Job job) {
        return Stream.of(job.company(), job.location()).filter(part -> !part.isBlank()).collect(Collectors.joining(" · "));
    }

    private static String escape(String text) {
        return HtmlUtils.htmlEscape(text, "UTF-8");
    }

    private static String idempotencyKey(User user, List<MatchedJob> matches) {
        String content = user.id() + matches.stream().map(match -> match.job().url()).collect(Collectors.joining(" "));
        return UUID.nameUUIDFromBytes(content.getBytes(StandardCharsets.UTF_8)).toString();
    }
}
