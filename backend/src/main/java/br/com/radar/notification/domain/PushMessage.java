package br.com.radar.notification.domain;

/** route: a tela do app que abre ao tocar, como "vaga-abc". */
public record PushMessage(String title, String body, String route) {}
