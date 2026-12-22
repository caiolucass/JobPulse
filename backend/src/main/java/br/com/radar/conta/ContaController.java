package br.com.radar.conta;

import br.com.radar.RadarProps;
import br.com.radar.vagas.Documentos;
import br.com.radar.web.Erro;
import br.com.radar.web.Limites;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
class ContaController {
    record Pedido(List<Documentos.Op> ops) {}

    private final Usuarios usuarios;
    private final Documentos documentos;
    private final Limites limites;
    private final RadarProps props;

    ContaController(Usuarios usuarios, Documentos documentos, Limites limites, RadarProps props) {
        this.usuarios = usuarios;
        this.documentos = documentos;
        this.limites = limites;
        this.props = props;
    }

    @GetMapping("/eu")
    Map<String, Object> eu(@AuthenticationPrincipal UsuarioLogado u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("servidor", true);
        for (String p : List.of("google", "linkedin")) m.put(p, props.provedores().containsKey(p) && props.provedores().get(p).pronto());
        if (!usuarios.vale(u)) return m;
        m.put("usuario", Map.of("email", u.email(), "nome", u.nome()));
        if (props.ia().pronta()) m.put("ia", Map.of("modelo", props.ia().modelo()));
        m.put("querEmail", usuarios.conta(u.id()).querEmail());
        m.put("email", props.email().pronto());
        return m;
    }

    @GetMapping(value = "/dados", produces = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<String> ler(@AuthenticationPrincipal UsuarioLogado u, @RequestParam(defaultValue = "") String apos) {
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).body(documentos.parte(usuarios.exigir(u), apos));
    }

    @PostMapping("/dados")
    Map<String, Object> gravar(@AuthenticationPrincipal UsuarioLogado u, @RequestBody Pedido p) {
        var id = usuarios.exigir(u);
        limites.usar("gravar:" + id, 600, Duration.ofHours(1));
        if (p.ops() == null || p.ops().size() > 200) throw new Erro(HttpStatus.BAD_REQUEST, "ops");
        return Map.of("ok", true, "recusados", documentos.aplicar(id, p.ops()));
    }

    @GetMapping("/acessos")
    List<Usuarios.Acesso> acessos(@AuthenticationPrincipal UsuarioLogado u) {
        return usuarios.acessos(usuarios.exigir(u));
    }

    /** Encerra a sessão em todos os aparelhos, inclusive neste. */
    @PostMapping("/sair-de-tudo")
    Map<String, Object> sairDeTudo(@AuthenticationPrincipal UsuarioLogado u, HttpServletRequest q) {
        usuarios.encerrarSessoes(usuarios.exigir(u));
        encerrar(q);
        return Map.of("ok", true);
    }

    @DeleteMapping("/dados")
    Map<String, Object> apagar(@AuthenticationPrincipal UsuarioLogado u, HttpServletRequest q) {
        usuarios.apagar(usuarios.exigir(u));
        encerrar(q);
        return Map.of("ok", true);
    }

    private static void encerrar(HttpServletRequest q) {
        var s = q.getSession(false);
        if (s != null) s.invalidate();
    }
}
