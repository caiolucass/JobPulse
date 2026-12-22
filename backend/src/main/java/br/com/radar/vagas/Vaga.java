package br.com.radar.vagas;

import java.io.Serializable;
import java.net.URI;
import java.util.LinkedHashMap;
import java.util.Map;
import tools.jackson.databind.JsonNode;

public record Vaga(String url, String cargo, String empresa, String local, String publicada, String descricao) implements Serializable {

    static Vaga de(JsonNode d) {
        return new Vaga(d.path("url").asString(""), d.path("cargo").asString(""), d.path("empresa").asString(""), d.path("local").asString(""), d.path("publicada").asString(""), d.path("descricao").asString(""));
    }

    static boolean linkSeguro(String u) {
        try {
            URI x = new URI(u);
            return "https".equalsIgnoreCase(x.getScheme()) && x.getHost() != null && x.getRawUserInfo() == null;
        } catch (Exception e) {
            return false;
        }
    }

    /** Mesmo cálculo de hash() em frontend/src/lib/util.js: a vaga tem o mesmo nome no app e aqui. */
    String id() {
        long a = 5381, b = 52711;
        for (int i = 0; i < url.length(); i++) {
            int c = url.charAt(i);
            a = ((a * 33) ^ c) & 0xffffffffL;
            b = ((b * 31) ^ c) & 0xffffffffL;
        }
        return Long.toString(a, 36) + Long.toString(b, 36);
    }

    Map<String, Object> documento(String agora) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("url", url);
        m.put("cargo", cargo);
        m.put("empresa", empresa);
        m.put("local", local);
        m.put("publicada", publicada);
        m.put("fonte", "Gupy");
        m.put("descricao", descricao);
        m.put("status", "nova");
        m.put("criada", agora);
        return m;
    }
}
