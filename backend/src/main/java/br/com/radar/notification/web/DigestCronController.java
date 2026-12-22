package br.com.radar.notification.web;

import br.com.radar.notification.application.DigestService;
import br.com.radar.notification.application.DigestService.Summary;
import br.com.radar.notification.domain.EmailDeliveryException;
import br.com.radar.notification.domain.EmailSender;
import br.com.radar.shared.web.ApiException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

/** Chamado uma vez por dia útil pela Vercel, com o CRON_SECRET. */
@RestController
class DigestCronController {

    private final DigestService digests;
    private final EmailSender emailSender;
    private final String secret;

    DigestCronController(DigestService digests, EmailSender emailSender, @Value("${radar.cron-secret}") String secret) {
        this.digests = digests;
        this.emailSender = emailSender;
        this.secret = secret;
    }

    @GetMapping("/api/cron")
    ResponseEntity<Summary> run(@RequestHeader(name = "authorization", defaultValue = "") String authorization) {
        if (!isAuthorized(authorization)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "sign_in_required");
        }
        if (!emailSender.isConfigured()) {
            throw new EmailDeliveryException(EmailDeliveryException.Reason.NOT_CONFIGURED);
        }
        Summary summary = digests.sendAll();
        return ResponseEntity.status(summary.failures() > 0 ? HttpStatus.INTERNAL_SERVER_ERROR : HttpStatus.OK).body(summary);
    }

    private boolean isAuthorized(String authorization) {
        return StringUtils.hasText(secret) && MessageDigest.isEqual(bytes(authorization), bytes("Bearer " + secret));
    }

    private static byte[] bytes(String text) {
        return text.getBytes(StandardCharsets.UTF_8);
    }
}
