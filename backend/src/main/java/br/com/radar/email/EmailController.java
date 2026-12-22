package br.com.radar.email;

import br.com.radar.conta.UsuarioLogado;
import br.com.radar.conta.Usuarios;
import br.com.radar.web.Limites;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
class EmailController {
    private static final MediaType HTML = MediaType.parseMediaType("text/html;charset=UTF-8");
    private final Correio correio;
    private final Usuarios usuarios;
    private final Limites limites;

    EmailController(Correio correio, Usuarios usuarios, Limites limites) {
        this.correio = correio;
        this.usuarios = usuarios;
        this.limites = limites;
    }

    @PostMapping("/api/email")
    Map<String, Object> teste(@AuthenticationPrincipal UsuarioLogado u) {
        var id = usuarios.exigir(u);
        limites.usar("email:" + id, 5, Duration.ofHours(1));
        correio.teste(usuarios.conta(id));
        return Map.of("ok", true);
    }

    record Escolha(boolean sim) {}

    @PostMapping("/api/avisos")
    Map<String, Object> avisos(@AuthenticationPrincipal UsuarioLogado u, @RequestBody Escolha e) {
        usuarios.quererEmail(usuarios.exigir(u), e.sim());
        return Map.of("querEmail", e.sim());
    }

    /** O link abre uma página com botão: antivírus que visitam links não cancelam sem querer. */
    @GetMapping("/api/cancelar")
    ResponseEntity<String> perguntar(@RequestParam(defaultValue = "") String t) {
        UUID token = token(t);
        if (token == null || !usuarios.descadastroExiste(token)) return pagina("Link vencido", "<p>Abra o app e desligue os avisos em Ajustes.</p>");
        return pagina("Parar de receber e-mails?", "<form method=\"post\" action=\"/api/cancelar?t=" + token + "\"><button>Parar de receber</button></form>");
    }

    @PostMapping("/api/cancelar")
    ResponseEntity<String> cancelar(@RequestParam(defaultValue = "") String t) {
        UUID token = token(t);
        if (token != null) usuarios.descadastrar(token);
        return pagina("Pronto", "<p>Você não vai mais receber e-mails do Radar de vagas.</p>");
    }

    private static UUID token(String t) {
        try {
            return UUID.fromString(t);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static ResponseEntity<String> pagina(String titulo, String corpo) {
        return ResponseEntity.ok().contentType(HTML).body("<!DOCTYPE html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>" + titulo + "</title></head><body><main><h1>" + titulo + "</h1>" + corpo + "</main></body></html>");
    }
}
