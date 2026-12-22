package br.com.radar.jobs.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.jobs.domain.Job;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class JobPageParserTest {

    private static final String URL = "https://jobs.lever.co/acme/1";

    private final JsonMapper json = JsonMapper.builder().build();
    private final JobPageParser parser = new JobPageParser(json);

    @Test
    void readsTheStandardJobPosting() {
        String html = """
                <script type="application/ld+json">{"@type":"BreadcrumbList"}</script>
                <script type="application/ld+json">{quebrado</script>
                <script type="application/ld+json">{"@type":"JobPosting","title":"Dev &amp; Lead","hiringOrganization":{"name":"Acme"},
                 "jobLocationType":"TELECOMMUTE","jobLocation":[{"address":{"addressLocality":"Recife","addressRegion":null,"addressCountry":"Brasil"}}],
                 "datePosted":"2026-12-01","description":"<p>Java</p><ul><li>Kafka</li><li>AWS&nbsp;SQS</li></ul>"}</script>""";
        assertThat(parser.readStandard(URL, html)).hasValue(new Job(URL, "Dev & Lead", "Acme", "Remoto · Recife, Brasil", LocalDate.of(2026, 12, 1), "Java\nKafka\nAWS SQS", ""));
    }

    @Test
    void readsGupyWithEveryPartOfTheDescription() {
        String url = "https://acme.gupy.io/job/abc";
        String html = """
                <script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"job":{"name":"Dev Java","addressCity":"","addressState":"",
                 "workplaceType":"remote","publishedAt":"2026-12-21T19:39:04.661Z","description":"<p>Sobre</p>","responsibilities":"<p>Criar</p>",
                 "prerequisites":"<p>Java</p>","relevantExperiences":null,
                 "careerPage":{"name":"Acme","urlLogo":"https://attachments.gupy.io/a.png"}}}}}</script>""";
        assertThat(parser.readGupy(url, html)).hasValue(new Job(url, "Dev Java", "Acme", "Remoto", LocalDate.of(2026, 12, 21), "Sobre\nCriar\nJava", "https://attachments.gupy.io/a.png"));
    }

    @Test
    void readsGreenhouse() {
        var data = json.readTree("""
                {"title":"Dev","company_name":"Acme","location":{"name":"Remote, Brazil"},"first_published":"2026-12-01T10:00:00-05:00","content":"&lt;p&gt;Java &amp;amp; AWS&lt;/p&gt;"}""");
        assertThat(parser.readGreenhouse(URL, data).orElseThrow().description()).isEqualTo("Java & AWS");
    }

    @Test
    void aPageWithoutAJobIsNotAJob() {
        assertThat(parser.readStandard(URL, "<html></html>")).isEmpty();
        assertThat(parser.readGupy(URL, "<script id=\"__NEXT_DATA__\">{}</script>")).isEmpty();
        assertThat(parser.readGreenhouse(URL, json.readTree("{\"title\":\"Dev\"}"))).isEmpty();
    }
}
