package br.com.radar.notification.web;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.web.CurrentUser;
import br.com.radar.notification.application.WhatsAppService;
import br.com.radar.notification.application.WhatsAppService.Failure;
import br.com.radar.notification.application.WhatsAppService.Status;
import br.com.radar.notification.application.WhatsAppService.WhatsAppException;
import br.com.radar.notification.domain.WhatsAppDeliveryException;
import br.com.radar.shared.security.RateLimiter;
import br.com.radar.shared.web.ApiException;
import java.time.Duration;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Avisos pelo WhatsApp, só com permissão da pessoa: informar o número,
 * consentir de forma explícita e confirmar o código. Erros genéricos, sem
 * nomear provedor nem configuração do servidor.
 */
@RestController
@RequestMapping("/api/notifications/whatsapp")
class WhatsAppController {

    record OptInRequest(String phone, boolean consent) {}

    record VerifyRequest(String code) {}

    private static final int OPT_INS_PER_HOUR = 3;
    private static final int VERIFIES_PER_HOUR = 10;

    private final WhatsAppService whatsapp;
    private final RateLimiter rateLimiter;

    WhatsAppController(WhatsAppService whatsapp, RateLimiter rateLimiter) {
        this.whatsapp = whatsapp;
        this.rateLimiter = rateLimiter;
    }

    @GetMapping
    Status status(@CurrentUser User user) {
        return whatsapp.status(user.id());
    }

    @PostMapping("/opt-in")
    Status optIn(@CurrentUser User user, @RequestBody OptInRequest request) {
        rateLimiter.consume("whatsapp-opt-in:" + user.id(), OPT_INS_PER_HOUR, Duration.ofHours(1));
        try {
            return whatsapp.optIn(user.id(), request.phone(), request.consent());
        } catch (WhatsAppException e) {
            throw apiError(e.failure());
        } catch (WhatsAppDeliveryException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "whatsapp_failed");
        }
    }

    @PostMapping("/resend")
    Status resend(@CurrentUser User user) {
        rateLimiter.consume("whatsapp-opt-in:" + user.id(), OPT_INS_PER_HOUR, Duration.ofHours(1));
        try {
            return whatsapp.resend(user.id());
        } catch (WhatsAppException e) {
            throw apiError(e.failure());
        } catch (WhatsAppDeliveryException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "whatsapp_failed");
        }
    }

    @PostMapping("/verify")
    Status verify(@CurrentUser User user, @RequestBody VerifyRequest request) {
        rateLimiter.consume("whatsapp-verify:" + user.id(), VERIFIES_PER_HOUR, Duration.ofHours(1));
        try {
            return whatsapp.verify(user.id(), request.code());
        } catch (WhatsAppException e) {
            throw apiError(e.failure());
        }
    }

    @DeleteMapping
    Status revoke(@CurrentUser User user) {
        return whatsapp.revoke(user.id());
    }

    private static ApiException apiError(Failure failure) {
        return switch (failure) {
            case UNAVAILABLE -> new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "whatsapp_unavailable");
            case CONSENT_REQUIRED -> new ApiException(HttpStatus.BAD_REQUEST, "whatsapp_consent_required");
            case PHONE_INVALID -> new ApiException(HttpStatus.BAD_REQUEST, "whatsapp_phone_invalid");
            case CODE_INVALID -> new ApiException(HttpStatus.BAD_REQUEST, "whatsapp_code_invalid");
            case TOO_MANY_CODES -> new ApiException(HttpStatus.TOO_MANY_REQUESTS, "limit_exceeded");
        };
    }
}
