package br.com.radar.jobs;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.jobs.domain.DocumentPath;
import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobMatcher;
import br.com.radar.jobs.domain.SearchProfile;
import br.com.radar.jobs.infrastructure.JobsConfig;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Os mesmos casos rodam em test/domain.test.mjs: app e servidor precisam concordar sobre o que combina. */
class JobRulesTest {

    private final JsonMapper json = JsonMapper.builder().build();

    @Test
    void matchesTheSameCasesAsTheFrontend() throws Exception {
        JsonNode cases = json.readTree(new ClassPathResource("matching-cases.json").getInputStream());
        var matcher = new JobMatcher(JobsConfig.readCatalog(json));
        var profile = SearchProfile.of("", String.join(", ", texts(cases.path("known"))), "", cases.path("minimum").asInt());
        for (JsonNode expected : cases.path("jobs")) {
            String title = expected.path("title").asString();
            var result = matcher.match(job("https://a.com", title, expected.path("description").asString()), profile);
            assertThat(result.commonTechnologies()).as(title).containsExactlyElementsOf(texts(expected.path("common")));
            assertThat(result.foreignLanguage().orElse("")).as(title).isEqualTo(expected.path("foreignLanguage").asString());
            assertThat(result.isMatch()).as(title).isEqualTo(expected.path("match").asBoolean());
        }
        for (JsonNode pair : cases.path("ids")) {
            assertThat(job(pair.path(0).asString(), "", "").id()).isEqualTo(pair.path(1).asString());
        }
    }

    @Test
    void acceptsOnlyHttpsLinksWithoutCredentials() {
        for (String url : List.of("http://a.com", "javascript:alert(1)", "https://gupy.io@evil.com/", "", "https:///x")) {
            assertThat(Job.isSafeUrl(url)).as(url).isFalse();
        }
        assertThat(Job.isSafeUrl("https://a.com/x")).isTrue();
    }

    @Test
    void knowsWhichDocumentsArePersonal() {
        assertThat(DocumentPath.parse("../x")).isEmpty();
        assertThat(DocumentPath.PROFILE.isPersonal()).isTrue();
        assertThat(new DocumentPath("curriculos/a").isPersonal()).isTrue();
        assertThat(new DocumentPath("vagas/a").isPersonal()).isFalse();
    }

    private static Job job(String url, String title, String description) {
        return new Job(url, title, "", "", null, description, "");
    }

    private static List<String> texts(JsonNode array) {
        List<String> texts = new ArrayList<>();
        array.forEach(node -> texts.add(node.asString()));
        return texts;
    }
}
