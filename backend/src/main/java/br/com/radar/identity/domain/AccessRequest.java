package br.com.radar.identity.domain;

import java.time.Instant;
import java.util.UUID;

/** Um pedido de acesso aguardando decisão do dono. Pedir não libera nada. */
public record AccessRequest(UUID id, String name, String email, String reason, Instant createdAt) {}
