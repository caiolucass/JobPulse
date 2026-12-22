package br.com.radar.identity.domain;

import java.util.UUID;

/** A pessoa saiu de todos os aparelhos. Quem guarda algo por aparelho deve esquecer. */
public record SessionsEnded(UUID userId) {}
