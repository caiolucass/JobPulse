package br.com.radar.vagas;

import br.com.radar.RadarProps;
import br.com.radar.conta.UsuarioLogado;
import br.com.radar.conta.Usuarios;
import br.com.radar.web.Erro;
import br.com.radar.web.Limites;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
class RodadaController {
    private static final Logger log = LoggerFactory.getLogger(RodadaController.class);
    private final Rodada rodada;
    private final Usuarios usuarios;
    private final Limites limites;
    private final RadarProps props;

    RodadaController(Rodada rodada, Usuarios usuarios, Limites limites, RadarProps props) {
        this.rodada = rodada;
        this.usuarios = usuarios;
        this.limites = limites;
        this.props = props;
    }

    @PostMapping("/api/buscar")
    Rodada.Resultado buscar(@AuthenticationPrincipal UsuarioLogado u) {
        var id = usuarios.exigir(u);
        limites.usar("buscar:" + id, 10, Duration.ofHours(1));
        return rodada.rodar(id, false);
    }

    /** Chamado uma vez por dia útil pela Vercel, com o CRON_SECRET. */
    @GetMapping("/api/cron")
    ResponseEntity<Map<String, Integer>> cron(@RequestHeader(name = "authorization", defaultValue = "") String quem) {
        if (!RadarProps.tem(props.cronSegredo()) || !MessageDigest.isEqual(quem.getBytes(StandardCharsets.UTF_8), ("Bearer " + props.cronSegredo()).getBytes(StandardCharsets.UTF_8))) throw new Erro(HttpStatus.UNAUTHORIZED, "cron");
        if (!props.email().pronto()) throw new Erro(HttpStatus.SERVICE_UNAVAILABLE, "email_config");
        int contas = 0, enviadas = 0, erros = 0;
        for (UUID id : usuarios.comEmail()) {
            contas++;
            try {
                enviadas += rodada.rodar(id, true).enviadas();
            } catch (RuntimeException e) {
                erros++;
                log.error("rodada falhou: {}", e instanceof Erro ? e.getMessage() : e.getClass().getName());
            }
        }
        return ResponseEntity.status(erros > 0 ? 500 : 200).body(Map.of("contas", contas, "enviadas", enviadas, "erros", erros));
    }
}
