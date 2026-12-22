package br.com.radar.conta;

import java.io.Serial;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/** Quem entrou. Fica na sessão, dentro do Redis. */
public class UsuarioLogado extends DefaultOidcUser {
    @Serial
    private static final long serialVersionUID = 1L;
    private final UUID id;
    private final String email;
    private final String nome;
    private final Instant desde;

    UsuarioLogado(OidcUser u, UUID id, String email, String nome) {
        super(u.getAuthorities(), u.getIdToken());
        this.id = id;
        this.email = email;
        this.nome = nome;
        this.desde = Instant.now();
    }

    public UUID id() {
        return id;
    }

    public String email() {
        return email;
    }

    Instant desde() {
        return desde;
    }

    public String nome() {
        return nome;
    }
}
