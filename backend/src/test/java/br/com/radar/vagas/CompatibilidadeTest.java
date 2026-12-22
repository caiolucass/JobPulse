package br.com.radar.vagas;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.List;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Os mesmos casos rodam em test/util.test.mjs: app e servidor precisam concordar sobre o que combina. */
class CompatibilidadeTest {
    private final JsonMapper json = JsonMapper.builder().build();

    private static List<String> textos(JsonNode n) {
        return StreamSupport.stream(n.spliterator(), false).map(JsonNode::asString).toList();
    }

    @Test
    void mesmosCasosDoApp() throws Exception {
        var c = json.readTree(new ClassPathResource("compatibilidade.json").getInputStream());
        var regra = new Compatibilidade(json);
        for (JsonNode v : c.path("vagas")) {
            var r = regra.combina(new Vaga("https://a.com", v.path("cargo").asString(), "", "", "", v.path("descricao").asString()), new HashSet<>(textos(c.path("minhas"))), c.path("minimo").asInt());
            assertThat(r.comuns()).as(v.path("cargo").asString()).containsExactlyElementsOf(textos(v.path("comuns")));
            assertThat(r.outra()).isEqualTo(v.path("outra").asString());
            assertThat(r.match()).isEqualTo(v.path("match").asBoolean());
        }
        for (JsonNode i : c.path("ids")) assertThat(new Vaga(i.path(0).asString(), "", "", "", "", "").id()).isEqualTo(i.path(1).asString());
    }

    @Test
    void linkSoHttpsSemUsuario() {
        for (String u : List.of("http://a.com", "javascript:alert(1)", "https://gupy.io@mau.com/", "", "https:///x")) assertThat(Vaga.linkSeguro(u)).as(u).isFalse();
        assertThat(Vaga.linkSeguro("https://a.com/x")).isTrue();
    }

    @Test
    void gupyRecusaDominioParecidoELimpaHtml() {
        assertThat(Gupy.converter(json.readTree("{\"jobUrl\":\"https://evilgupy.io/1\",\"name\":\"x\"}"))).isNull();
        assertThat(Gupy.converter(json.readTree("{\"jobUrl\":\"https://a.gupy.io/1\",\"name\":\"x\",\"careerPageName\":\"Confidencial\"}"))).isNull();
        var v = Gupy.converter(json.readTree("{\"jobUrl\":\"https://a.gupy.io/1\",\"name\":\"Dev\",\"careerPageName\":\"Acme\",\"description\":\"<p>Java</p>\",\"publishedDate\":\"2026-12-01T00:00:00Z\"}"));
        assertThat(v.descricao()).isEqualTo("Java");
        assertThat(v.publicada()).isEqualTo("2026-12-01");
    }
}
