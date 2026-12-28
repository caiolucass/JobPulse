package br.com.radar.identity.domain;

import java.time.Instant;
import java.util.Optional;

public interface PersonalCredentialRepository {

    Optional<PersonalCredential> findByEmail(String email);

    /** Cria a conta ainda não confirmada (senha descartável até o código confirmar). */
    boolean create(String email, String name, String passwordHash);

    /** Aplica nome/senha do cadastro confirmado pelo código e marca o e-mail como confirmado. */
    void applyVerified(String email, String name, String passwordHash, Instant at);

    void changePassword(String email, String passwordHash, Instant at);

    /** Apaga credencial e códigos (apagar conta / sair da lista de liberados). */
    void delete(String email);

    /**
     * Guarda o hash do código junto do cadastro pendente. Código novo invalida o anterior;
     * devolve false se o último código é recente demais (espera de reenvio).
     */
    boolean saveCode(String email, String purpose, String codeHash, Instant expiresAt, Instant notBefore,
            String pendingName, String pendingPasswordHash);

    record StoredCode(String codeHash, Instant expiresAt, int attempts, String pendingName,
            String pendingPasswordHash) {}

    /**
     * Conta uma tentativa de forma atômica: só devolve o código se ainda há tentativa e validade.
     * Rajada paralela não fura o teto.
     */
    Optional<StoredCode> consumeAttempt(String email, String purpose, int maxAttempts, Instant now);

    /** Consome o código certo uma única vez: só o primeiro pedido paralelo vence. */
    boolean claimCode(String email, String purpose, String codeHash);

    void deleteCode(String email, String purpose);
}
