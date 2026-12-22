package br.com.radar.shared.web;

import org.springframework.http.HttpStatus;

/** Falha esperada. O app recebe só o código e mostra o texto dele. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String code) {
        super(code, null, false, false);
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }
}
