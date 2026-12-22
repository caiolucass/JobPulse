package br.com.radar.notification.web;

import br.com.radar.notification.domain.EmailDeliveryException;
import br.com.radar.shared.web.ErrorBody;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
class EmailExceptionHandler {

    @ExceptionHandler
    ResponseEntity<ErrorBody> handle(EmailDeliveryException e) {
        return switch (e.reason()) {
            case NOT_CONFIGURED -> respond(HttpStatus.SERVICE_UNAVAILABLE, "email_not_configured");
            case RECIPIENT_REFUSED -> respond(HttpStatus.BAD_GATEWAY, "email_recipient_refused");
            case UNAVAILABLE -> respond(HttpStatus.BAD_GATEWAY, "email_failed");
        };
    }

    private static ResponseEntity<ErrorBody> respond(HttpStatus status, String code) {
        return ResponseEntity.status(status).body(new ErrorBody(code));
    }
}
