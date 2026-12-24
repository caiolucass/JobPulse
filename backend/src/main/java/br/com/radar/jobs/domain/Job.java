package br.com.radar.jobs.domain;

import java.io.Serializable;
import java.net.URI;
import java.net.URISyntaxException;
import java.time.LocalDate;
import java.util.Objects;

/** Uma vaga anunciada. Só existe com link seguro. Sem logotipo, logo é vazio. */
public record Job(String url, String title, String company, String location, LocalDate publishedOn, String description, String logo, LocalDate expiresOn) implements Serializable {

    public Job(String url, String title, String company, String location, LocalDate publishedOn, String description, String logo) {
        this(url, title, company, location, publishedOn, description, logo, null);
    }

    private static final long UNSIGNED_INT = 0xffffffffL;

    public Job {
        if (!isSafeUrl(url)) {
            throw new IllegalArgumentException("Link de vaga inválido");
        }
        logo = Objects.requireNonNullElse(logo, "");
    }

    public static boolean isSafeUrl(String url) {
        if (url == null) {
            return false;
        }
        try {
            URI uri = new URI(url);
            return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null && uri.getRawUserInfo() == null;
        } catch (URISyntaxException e) {
            return false;
        }
    }

    /** Mesmo cálculo de hash() em frontend/src/domain/text.js: a vaga tem o mesmo id no app e aqui. */
    public String id() {
        long a = 5381;
        long b = 52711;
        for (int i = 0; i < url.length(); i++) {
            int code = url.charAt(i);
            a = ((a * 33) ^ code) & UNSIGNED_INT;
            b = ((b * 31) ^ code) & UNSIGNED_INT;
        }
        return Long.toString(a, 36) + Long.toString(b, 36);
    }

    public boolean isPublishedSince(LocalDate date) {
        return publishedOn != null && !publishedOn.isBefore(date);
    }

    public boolean isExpiredOn(LocalDate date) {
        return expiresOn != null && expiresOn.isBefore(date);
    }
}
