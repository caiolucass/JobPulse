package br.com.radar.identity.domain;

import java.time.Instant;

/** Um acesso à conta, para a pessoa reconhecer ou estranhar. */
public record SignIn(Instant at, String provider, String device) {}
