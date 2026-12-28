package br.com.radar.identity.domain;

import java.time.Instant;

/** Conta pessoal: e-mail confirmado por código e senha só como hash. */
public record PersonalCredential(String email, String name, String passwordHash, Instant verifiedAt) {

    public boolean verified() {
        return verifiedAt != null;
    }
}
