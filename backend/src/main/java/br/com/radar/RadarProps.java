package br.com.radar;

import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("radar")
public record RadarProps(String appUrl, List<String> emailsPermitidos, String cronSegredo, String dadosChave, int limiteIp, String gupyUrl, Ia ia, Email email, Map<String, Provedor> provedores) {

    public RadarProps {
        appUrl = appUrl.strip().replaceAll("/+$", "");
        emailsPermitidos = emailsPermitidos == null ? List.of() : emailsPermitidos.stream().map(e -> e.strip().toLowerCase(Locale.ROOT)).filter(e -> !e.isEmpty()).toList();
        provedores = provedores == null ? Map.of() : Map.copyOf(provedores);
    }

    public record Provedor(String id, String segredo, String autorizar, String token, String jwks, String perfil, String emissor, boolean nonce) {
        public boolean pronto() {
            return tem(id) && tem(segredo);
        }
    }

    public record Ia(String url, String modelo, String chave, int limiteDia) {
        /** A chave vai junto do pedido: só https, ou http no próprio computador. */
        public boolean pronta() {
            if (!tem(url) || !tem(modelo)) return false;
            URI u = URI.create(url.strip());
            return "https".equals(u.getScheme()) || ("http".equals(u.getScheme()) && List.of("localhost", "127.0.0.1").contains(u.getHost()));
        }
    }

    public record Email(String url, String chave, String remetente) {
        public boolean pronto() {
            return tem(chave);
        }
    }

    /** Lista vazia não libera ninguém. */
    public boolean permitido(String email) {
        return email != null && emailsPermitidos.contains(email.toLowerCase(Locale.ROOT));
    }

    public boolean seguro() {
        return appUrl.startsWith("https://");
    }

    public static boolean tem(String s) {
        return s != null && !s.isBlank();
    }
}
