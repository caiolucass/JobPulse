package br.com.radar.shared.web;

import org.springframework.http.HttpStatus;

/** Falha esperada. O app recebe só o código e mostra o texto dele. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String code) {
        super(code, null, false, false);
        this.status = status;
        this.code = code;
    }

    public HttpStatus status() {
        return status;
    }

    public String code() {
        return code;
    }
}
