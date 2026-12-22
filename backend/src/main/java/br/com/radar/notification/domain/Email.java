package br.com.radar.notification.domain;

import java.util.Optional;

/** idempotencyKey: o serviço não entrega duas vezes o mesmo valor. Vazio quando repetir não faz mal. */
public record Email(String to, String subject, String html, String text, String unsubscribeUrl, Optional<String> idempotencyKey) {}
