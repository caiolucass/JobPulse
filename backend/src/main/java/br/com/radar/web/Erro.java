package br.com.radar.web;

import org.springframework.http.HttpStatus;

/** Falha esperada: o app recebe só o código e mostra o texto dele. */
public class Erro extends RuntimeException {
    private final HttpStatus status;

    public Erro(HttpStatus status, String codigo) {
        super(codigo, null, false, false);
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }
}
