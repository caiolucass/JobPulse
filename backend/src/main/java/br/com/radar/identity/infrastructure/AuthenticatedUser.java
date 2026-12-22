package br.com.radar.identity.infrastructure;

import java.io.Serial;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/** Quem entrou. Vai para a sessão, no Redis. */
public class AuthenticatedUser extends DefaultOidcUser {

    @Serial
    private static final long serialVersionUID = 1L;

    private final UUID accountId;
    private final String displayName;
    private final Instant signedInAt;

    AuthenticatedUser(OidcUser source, UUID accountId, String displayName) {
        super(source.getAuthorities(), source.getIdToken());
        this.accountId = accountId;
        this.displayName = displayName;
        this.signedInAt = Instant.now();
    }

    public UUID accountId() {
        return accountId;
    }

    public String displayName() {
        return displayName;
    }

    public Instant signedInAt() {
        return signedInAt;
    }
}
