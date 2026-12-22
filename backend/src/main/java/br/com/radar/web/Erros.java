package br.com.radar.web;

import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
class Erros {
    private static final Logger log = LoggerFactory.getLogger(Erros.class);

    @ExceptionHandler(Erro.class)
    ResponseEntity<Map<String, String>> esperado(Erro e) {
        return ResponseEntity.status(e.status()).body(Map.of("erro", e.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Map<String, String>> ilegivel() {
        return ResponseEntity.badRequest().body(Map.of("erro", "json"));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Map<String, String>> resto(Exception e) throws Exception {
        if (e instanceof AccessDeniedException || e instanceof AuthenticationException) throw e;
        if (e instanceof ErrorResponse r) return ResponseEntity.status(r.getStatusCode()).body(Map.of("erro", "pedido"));
        // Só o tipo: a mensagem de um erro de banco pode trazer trecho do currículo.
        StackTraceElement[] onde = e.getStackTrace();
        log.error("falha {} em {}", e.getClass().getName(), onde.length > 0 ? onde[0] : "?");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("erro", "interno"));
    }
}
