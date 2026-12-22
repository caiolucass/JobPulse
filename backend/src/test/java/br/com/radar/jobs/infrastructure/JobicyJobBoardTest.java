package br.com.radar.jobs.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class JobicyJobBoardTest {

    private final JsonMapper json = JsonMapper.builder().build();

    @Test
    void readsTheJobAndKeepsTheOriginalLink() {
        Job job = read("""
                {"url":"https://jobicy.com/jobs/1-dev","jobTitle":"Java Dev &amp; Lead","companyName":"Acme","jobGeo":"LATAM,  Brazil",
                 "pubDate":"2026-12-16T10:46:52+00:00","companyLogo":"https://jobicy.com/data/a.png","jobDescription":"<p>Java &amp; AWS</p>"}""").getFirst();
        assertThat(job).isEqualTo(new Job("https://jobicy.com/jobs/1-dev", "Java Dev & Lead", "Acme", "Remoto · LATAM, Brasil", LocalDate.of(2026, 12, 16), "Java & AWS", "https://jobicy.com/data/a.png"));
    }

    @Test
    void ignoresLinksAndLogosFromOtherPlaces() {
        assertThat(read("{\"url\":\"https://jobicy.com.mau.com/jobs/1\",\"jobTitle\":\"x\"}")).isEmpty();
        assertThat(read("{\"url\":\"https://jobicy.com/jobs/1\",\"jobTitle\":\"x\",\"companyLogo\":\"https://mau.com/a.png\"}").getFirst().logo()).isEmpty();
    }

    @Test
    void searchesByTechnologyBecauseTheBoardIsInEnglish() throws Exception {
        List<String> searches = new ArrayList<>();
        JobBoard source = terms -> {
            searches.add(terms);
            return List.of();
        };
        JobBoard board = new TechnologyJobBoard(source, JobsConfig.readCatalog(json));
        board.search("Desenvolvedor Java Sênior");
        board.search("Desenvolvedor Java e Kotlin");
        board.search("Engenheiro de Software");
        assertThat(searches).containsExactly("Java", "Java,Kotlin");
    }

    private List<Job> read(String node) {
        return JobicyJobBoard.toJob(json.readTree(node)).stream().toList();
    }
}
