package br.com.radar.identity.domain;

import java.time.Instant;

/** Um e-mail liberado pelo dono dentro do app. */
public record AllowedEmail(String email, String addedBy, Instant createdAt) {}
