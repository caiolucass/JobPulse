package br.com.radar.shared.web;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.MediaType;

/** Formato único de erro, também nas respostas dadas antes de chegar a um controller. */
public record ErrorBody(String error) {

    public static void write(HttpServletResponse response, int status, String code) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write("{\"error\":\"Unexpected error\"}");
    }
}
