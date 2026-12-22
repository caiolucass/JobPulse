package br.com.radar.notification.infrastructure;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("radar.email")
record EmailProperties(String url, String apiKey, String from) {}
