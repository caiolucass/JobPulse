package br.com.radar.ia;

import br.com.radar.RadarProps;
import br.com.radar.conta.UsuarioLogado;
import br.com.radar.conta.Usuarios;
import br.com.radar.web.Erro;
import br.com.radar.web.Http;
import br.com.radar.web.Limites;
import java.net.URI;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

/** Repassa o pedido para a IA configurada, no formato da OpenAI. A chave não sai do servidor. */
@RestController
class IaController {
    record Pedido(String texto) {}

    private final Http http;
    private final Usuarios usuarios;
    private final Limites limites;
    private final RadarProps props;

    IaController(Http http, Usuarios usuarios, Limites limites, RadarProps props) {
        this.http = http;
        this.usuarios = usuarios;
        this.limites = limites;
        this.props = props;
    }

    @PostMapping("/api/ia")
    Map<String, Object> perguntar(@AuthenticationPrincipal UsuarioLogado u, @RequestBody Pedido p) {
        var id = usuarios.exigir(u);
        var ia = props.ia();
        if (!ia.pronta()) throw new Erro(HttpStatus.SERVICE_UNAVAILABLE, "ia_config");
        if (!RadarProps.tem(p.texto()) || p.texto().length() > 200_000) throw new Erro(HttpStatus.BAD_REQUEST, "texto");
        limites.usar("ia:" + id + ":" + LocalDate.now(ZoneOffset.UTC), ia.limiteDia(), Duration.ofDays(1));
        var r = http.pedir(URI.create(ia.url().strip().replaceAll("/+$", "") + "/chat/completions"), Duration.ofSeconds(280),
            RadarProps.tem(ia.chave()) ? Map.of("authorization", "Bearer " + ia.chave().strip()) : Map.of(),
            Map.of("model", ia.modelo(), "messages", List.of(Map.of("role", "user", "content", p.texto()))));
        if (r.status() != 200) throw new Erro(HttpStatus.BAD_GATEWAY, switch (r.status()) {
            case 401, 403 -> "ia_chave";
            case 402 -> "ia_saldo";
            case 404 -> "ia_modelo";
            case 429 -> "rate_limited";
            default -> "ia_erro";
        });
        JsonNode e = r.corpo().path("choices").path(0);
        String t = e.path("message").path("content").asString("");
        if (t.isBlank()) throw new Erro(HttpStatus.BAD_GATEWAY, "empty_completion");
        return Map.of("texto", t, "cortado", "length".equals(e.path("finish_reason").asString("")));
    }
}
