package br.com.radar.shared.web;

import br.com.radar.shared.security.RateLimitExceededException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler
    ResponseEntity<ErrorBody> handle(ApiException e) {
        return respond(e.status(), e.code());
    }

    @ExceptionHandler
    ResponseEntity<ErrorBody> handle(RateLimitExceededException e) {
        return respond(HttpStatus.TOO_MANY_REQUESTS, RateLimitExceededException.CODE);
    }

    @ExceptionHandler
    ResponseEntity<ErrorBody> handle(HttpMessageNotReadableException e) {
        // Corpo chunked maior que o teto só aparece durante a leitura do JSON.
        for (Throwable cause = e; cause != null; cause = cause.getCause()) {
            if (cause instanceof RequestGuardFilter.BodyTooLargeException) {
                return respond(HttpStatusCode.valueOf(413), "body_too_large");
            }
        }
        return respond(HttpStatus.BAD_REQUEST, "invalid_body");
    }

    @ExceptionHandler
    ResponseEntity<ErrorBody> handle(Exception e) throws Exception {
        if (e instanceof AccessDeniedException || e instanceof AuthenticationException) {
            throw e; // quem responde é o Spring Security
        }
        if (e instanceof ErrorResponse response) {
            return respond(response.getStatusCode(), "invalid_request");
        }
        logWithoutContent(e);
        return respond(HttpStatus.INTERNAL_SERVER_ERROR, "internal_error");
    }

    /** Só o tipo e o lugar: a mensagem de um erro de banco pode trazer trecho do currículo. */
    private static void logWithoutContent(Exception e) {
        StackTraceElement[] trace = e.getStackTrace();
        log.error("Falha inesperada: {} em {}", e.getClass().getName(), trace.length > 0 ? trace[0] : "?");
    }

    private static ResponseEntity<ErrorBody> respond(HttpStatusCode status, String code) {
        return ResponseEntity.status(status).body(new ErrorBody(code));
    }
}
