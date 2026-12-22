package br.com.radar.vagas;

import br.com.radar.RadarProps;
import br.com.radar.conta.Usuarios;
import br.com.radar.email.Correio;
import br.com.radar.web.Limites;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Busca vagas para uma conta, grava as novas e, na rodada diária, envia as compatíveis por e-mail. */
@Service
public class Rodada {
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Resultado(int novas, int enviadas, int falhas, int buscas, String pulou) {
        static Resultado pulou(String motivo) {
            return new Resultado(0, 0, 0, 0, motivo);
        }
    }

    public record Compativel(Vaga vaga, List<String> comuns) {}

    private static final Logger log = LoggerFactory.getLogger(Rodada.class);
    private static final int MAX_NOVAS = 60, DIAS = 14;

    private final Usuarios usuarios;
    private final Documentos documentos;
    private final Compatibilidade compatibilidade;
    private final Gupy gupy;
    private final Correio correio;
    private final Limites limites;
    private final RadarProps props;

    Rodada(Usuarios usuarios, Documentos documentos, Compatibilidade compatibilidade, Gupy gupy, Correio correio, Limites limites, RadarProps props) {
        this.usuarios = usuarios;
        this.documentos = documentos;
        this.compatibilidade = compatibilidade;
        this.gupy = gupy;
        this.correio = correio;
        this.limites = limites;
        this.props = props;
    }

    public Resultado rodar(UUID id, boolean enviar) {
        // A Vercel pode chamar a mesma rodada duas vezes.
        if (!limites.travar(id.toString(), Duration.ofMinutes(10))) return Resultado.pulou("em andamento");
        try {
            var conta = usuarios.conta(id);
            var perfil = documentos.perfil(id);
            if (!props.permitido(conta.email()) || (enviar && !conta.querEmail())) return Resultado.pulou("desligado");
            var minhas = compatibilidade.doPerfil(perfil);
            var vistas = documentos.idsDeVagas(id);
            var agora = Instant.now().truncatedTo(ChronoUnit.MILLIS);
            String corte = LocalDate.now(ZoneId.of("America/Sao_Paulo")).minusDays(DIAS).toString();
            int novas = 0, falhas = 0;
            for (String cargo : perfil.cargos()) {
                List<Vaga> achadas;
                try {
                    achadas = gupy.buscar(cargo);
                } catch (IllegalStateException e) {
                    log.warn("{}", e.getMessage());
                    falhas++;
                    continue;
                }
                for (Vaga v : achadas) {
                    if (novas >= MAX_NOVAS || v.publicada().compareTo(corte) < 0 || vistas.contains(v.id())) continue;
                    var c = compatibilidade.combina(v, minhas, perfil.minimo());
                    if (!c.outra().isEmpty() || c.comuns().isEmpty()) continue;
                    vistas.add(v.id());
                    novas++;
                    documentos.gravar(id, "vagas/" + v.id(), v.documento(agora.toString()));
                    if (c.match()) documentos.gravar(id, "avisos/m-" + v.id(), aviso(v, agora));
                }
            }
            if (!enviar) return new Resultado(novas, 0, falhas, perfil.cargos().size(), null);
            Instant desde = conta.emailAte() == null ? agora.minus(2, ChronoUnit.DAYS) : conta.emailAte().toInstant();
            var lista = documentos.avisadas(id, desde).stream()
                .map(v -> new Compativel(v, compatibilidade.combina(v, minhas, perfil.minimo()).comuns()))
                .sorted(Comparator.comparingInt((Compativel c) -> c.comuns().size()).reversed()).toList();
            if (!lista.isEmpty()) {
                correio.vagas(conta, lista);
                // Só avança depois do envio: se falhar, amanhã tenta de novo.
                usuarios.enviadoAte(id, agora);
            }
            return new Resultado(novas, lista.size(), falhas, perfil.cargos().size(), null);
        } finally {
            limites.soltar(id.toString());
        }
    }

    private static Map<String, Object> aviso(Vaga v, Instant agora) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("tipo", "match");
        m.put("texto", v.cargo() + " · " + v.empresa());
        m.put("vagaId", v.id());
        m.put("criado", agora.toString());
        m.put("lido", false);
        return m;
    }
}
