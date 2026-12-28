package br.com.radar.identity.application;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.AllowedEmailRepository;
import br.com.radar.identity.domain.PersonalCredentialRepository;
import br.com.radar.identity.domain.User;
import br.com.radar.shared.web.ApiException;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

/** A lista de e-mails liberados, gerenciada só pelo administrador. */
@Service
public class AccessService {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final int MAX_EMAIL = 254;

    /** Um e-mail da lista como a tela mostra: o da reserva não sai pelo app. */
    public record Entry(String email, boolean removable, boolean owner) {}

    private final AccessPolicy accessPolicy;
    private final AllowedEmailRepository stored;
    private final PersonalCredentialRepository credentials;

    AccessService(AccessPolicy accessPolicy, AllowedEmailRepository stored, PersonalCredentialRepository credentials) {
        this.accessPolicy = accessPolicy;
        this.stored = stored;
        this.credentials = credentials;
    }

    public List<Entry> list(User requester) {
        requireAdmin(requester);
        List<Entry> entries = new ArrayList<>();
        for (String email : accessPolicy.bootstrapEmails()) {
            entries.add(new Entry(email, false, accessPolicy.isOwner(email)));
        }
        stored.findAll().stream()
                .filter(allowed -> !accessPolicy.isBootstrap(allowed.email()))
                .forEach(allowed -> entries.add(new Entry(allowed.email(), true, false)));
        return entries;
    }

    public Entry add(User requester, String rawEmail) {
        requireAdmin(requester);
        String email = AccessPolicy.normalize(rawEmail);
        if (email.length() > MAX_EMAIL || !EMAIL.matcher(email).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_email");
        }
        if (accessPolicy.allows(email) || !stored.add(email, requester.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "email_already_allowed");
        }
        return new Entry(email, true, false);
    }

    public void remove(User requester, String rawEmail) {
        requireAdmin(requester);
        String email = AccessPolicy.normalize(rawEmail);
        if (accessPolicy.isBootstrap(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "email_protected");
        }
        if (!stored.remove(email)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "email_not_allowed");
        }
        credentials.delete(email);
    }

    private void requireAdmin(User requester) {
        if (!accessPolicy.isAdmin(requester.email())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "access_forbidden");
        }
    }
}
