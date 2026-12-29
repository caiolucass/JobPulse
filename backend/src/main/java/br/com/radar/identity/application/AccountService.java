package br.com.radar.identity.application;

import br.com.radar.identity.domain.AdminPolicy;
import br.com.radar.identity.domain.PersonalCredentialRepository;
import br.com.radar.identity.domain.SessionsEnded;
import br.com.radar.identity.domain.SignIn;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.domain.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

@Service
public class AccountService {

    private final UserRepository users;
    private final AdminPolicy adminPolicy;
    private final ApplicationEventPublisher events;
    private final PersonalCredentialRepository credentials;

    AccountService(UserRepository users, AdminPolicy adminPolicy, ApplicationEventPublisher events,
            PersonalCredentialRepository credentials) {
        this.users = users;
        this.adminPolicy = adminPolicy;
        this.events = events;
        this.credentials = credentials;
    }

    /** Entrada aberta: e-mail confirmado (quem chama confere) entra; conta nova nasce aqui. */
    public User signIn(String email, String name) {
        return users.findOrCreate(AdminPolicy.normalize(email), name);
    }

    /** A conta por trás de uma sessão, se ela ainda vale. */
    public Optional<User> findActive(UUID id, Instant signedInAt) {
        return users.findById(id).filter(user -> adminPolicy.isSessionValid(user, signedInAt, Instant.now()));
    }

    public void recordSignIn(UUID id, String provider, String device) {
        users.recordSignIn(id, provider, device);
    }

    public List<SignIn> recentSignIns(UUID id) {
        return users.findRecentSignIns(id);
    }

    public void signOutEverywhere(UUID id) {
        users.invalidateSessions(id, Instant.now());
        events.publishEvent(new SessionsEnded(id));
    }

    public void delete(UUID id) {
        users.findById(id).ifPresent(user -> credentials.delete(user.email()));
        users.delete(id);
    }
}
