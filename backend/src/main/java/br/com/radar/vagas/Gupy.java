package br.com.radar.vagas;

import br.com.radar.RadarProps;
import br.com.radar.web.Http;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/** Busca pública do portal da Gupy, sem login. O resultado fica 30 minutos no Redis. */
@Component
public class Gupy {
    private static final Map<String, String> MODELO = Map.of("remote", "Remoto", "hybrid", "Híbrido", "on-site", "Presencial");
    private final Http http;
    private final RadarProps props;

    Gupy(Http http, RadarProps props) {
        this.http = http;
        this.props = props;
    }

    @Cacheable(cacheNames = "gupy", key = "#termo.toLowerCase()")
    public ArrayList<Vaga> buscar(String termo) {
        var r = http.pedir(URI.create(props.gupyUrl() + "?limit=50&offset=0&jobName=" + URLEncoder.encode(termo, StandardCharsets.UTF_8)), Duration.ofSeconds(20), Map.of(), null);
        if (r.status() != 200 || !r.corpo().path("data").isArray()) throw new IllegalStateException("gupy " + r.status());
        var l = new ArrayList<Vaga>();
        for (JsonNode j : r.corpo().path("data")) {
            var v = converter(j);
            if (v != null) l.add(v);
        }
        return l;
    }

    static Vaga converter(JsonNode j) {
        String url = j.path("jobUrl").asString("");
        if (!Vaga.linkSeguro(url)) return null;
        String host = URI.create(url).getHost();
        String empresa = corta(j.path("careerPageName").asString("").strip(), 200);
        if (!(host.equals("gupy.io") || host.endsWith(".gupy.io")) || empresa.matches("(?i)(empresa\\s+)?confidencial")) return null;
        String cidade = juntar(", ", j.path("city").asString(""), j.path("state").asString(""));
        String local = juntar(" · ", MODELO.getOrDefault(j.path("workplaceType").asString(""), ""), cidade);
        String quando = j.path("publishedDate").asString("");
        String descricao = j.path("description").asString("").replaceAll("<[^>]+>", " ").replaceAll("[ \\t]+", " ").replace("\u0000", "").strip();
        return new Vaga(url, corta(j.path("name").asString("Vaga sem título").strip(), 300), empresa, corta(local, 200), quando.matches("\\d{4}-\\d\\d-\\d\\d.*") ? quando.substring(0, 10) : "", corta(descricao, 12_000));
    }

    private static String juntar(String sep, String... x) {
        return Stream.of(x).filter(s -> !s.isBlank()).collect(Collectors.joining(sep));
    }

    private static String corta(String s, int n) {
        return s.length() > n ? s.substring(0, n) : s;
    }
}
