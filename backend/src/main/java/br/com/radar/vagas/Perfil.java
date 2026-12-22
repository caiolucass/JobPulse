package br.com.radar.vagas;

import java.util.Arrays;
import java.util.List;
import tools.jackson.databind.JsonNode;

record Perfil(String cv, List<String> cargos, String tecs, int minimo) {
    static final Perfil VAZIO = new Perfil("", List.of(), "", 3);

    static Perfil de(JsonNode d) {
        var cargos = Arrays.stream(d.path("alvo").asString("").split(",")).map(String::strip).filter(s -> !s.isEmpty()).limit(4).toList();
        return new Perfil(d.path("cv").asString(""), cargos, d.path("tecs").asString(""), Math.clamp(d.path("minimo").asInt(3), 1, 15));
    }
}
