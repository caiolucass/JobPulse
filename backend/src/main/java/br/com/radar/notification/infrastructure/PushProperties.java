package br.com.radar.notification.infrastructure;

import java.util.regex.Pattern;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** allowedOrigins: só estes serviços recebem pedidos, porque o endereço vem do navegador. */
@ConfigurationProperties("radar.push")
record PushProperties(Pattern allowedOrigins) {}
