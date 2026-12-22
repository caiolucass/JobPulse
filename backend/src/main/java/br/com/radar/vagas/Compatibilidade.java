package br.com.radar.vagas;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Mesma regra de combina() em frontend/src/lib/util.js. Os casos de teste são os mesmos dos dois lados. */
@Component
class Compatibilidade {
    record Resultado(List<String> comuns, String outra, boolean match) {}

    private final Map<String, Pattern> tecnologias = new LinkedHashMap<>();
    private final Set<String> linguagens = new LinkedHashSet<>();

    Compatibilidade(JsonMapper json) throws IOException {
        JsonNode j;
        try (var in = new ClassPathResource("tecnologias.json").getInputStream()) {
            j = json.readTree(in);
        }
        for (var e : j.path("tecnologias").properties()) tecnologias.put(e.getKey(), Pattern.compile("(?<![\\p{L}\\p{N}_])(?:" + e.getValue().asString() + ")(?![\\p{L}\\p{N}_])", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE));
        for (JsonNode l : j.path("linguagens")) linguagens.add(l.asString());
    }

    Set<String> tecnologias(String texto) {
        Set<String> s = new LinkedHashSet<>();
        tecnologias.forEach((n, p) -> { if (p.matcher(texto).find()) s.add(n); });
        return s;
    }

    Set<String> doPerfil(Perfil p) {
        return tecnologias(p.tecs() + "\n" + p.cv());
    }

    Resultado combina(Vaga v, Set<String> minhas, int minimo) {
        List<String> comuns = tecnologias(v.cargo() + " " + v.descricao()).stream().filter(minhas::contains).toList();
        List<String> doTitulo = tecnologias(v.cargo()).stream().filter(linguagens::contains).toList();
        String outra = doTitulo.isEmpty() || doTitulo.stream().anyMatch(minhas::contains) ? "" : doTitulo.getFirst();
        return new Resultado(comuns, outra, outra.isEmpty() && comuns.size() >= minimo);
    }
}
