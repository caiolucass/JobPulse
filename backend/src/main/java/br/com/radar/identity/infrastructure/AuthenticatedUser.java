package br.com.radar.identity.infrastructure;

import java.io.Serial;
import java.io.Serializable;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/**
 * Quem entrou, por qualquer porta (Google, GitHub, LinkedIn ou conta pessoal). Vai para a sessão, no Redis.
 * O token do provedor não é guardado: só a conta, o nome e quando entrou.
 */
public class AuthenticatedUser implements OidcUser, Serializable {

    @Serial
    private static final long serialVersionUID = 2L;

    private final UUID accountId;
    private final String email;
    private final String displayName;
    private final Instant signedInAt;

    AuthenticatedUser(OidcUser source, UUID accountId, String displayName) {
        this(accountId, source.getEmail(), displayName);
    }

    public AuthenticatedUser(UUID accountId, String email, String displayName) {
        this.accountId = accountId;
        this.email = email;
        this.displayName = displayName == null ? "" : displayName;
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

    @Override
    public Map<String, Object> getClaims() {
        return Map.of("sub", accountId.toString(), "email", email, "name", displayName);
    }

    @Override
    public OidcUserInfo getUserInfo() {
        return null;
    }

    @Override
    public OidcIdToken getIdToken() {
        return null;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Override
    public String getName() {
        return accountId.toString();
    }

    @Override
    public Map<String, Object> getAttributes() {
        return getClaims();
    }
}
