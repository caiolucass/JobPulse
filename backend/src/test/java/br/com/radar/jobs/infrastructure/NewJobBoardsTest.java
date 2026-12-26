package br.com.radar.jobs.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.jobs.domain.Job;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class NewJobBoardsTest {

    private final JsonMapper json = JsonMapper.builder().build();
    private final LocalDate today = LocalDate.of(2026, 12, 24);

    @Test
    void himalayasKeepsCreditOriginalLinkAndExpiry() {
        Job job = HimalayasJobBoard.toJob(json.readTree("""
                {"title":"Senior Java Developer","companyName":"Acme","locationRestrictions":["Brazil"],
                 "companyLogo":"https://cdn-images.himalayas.app/acme-logo","description":"<p>Java e Spring</p>","pubDate":1798070400,"expiryDate":1800652800,
                 "applicationLink":"https://himalayas.app/companies/acme/jobs/senior-java?utm_source=api"}"""), today).orElseThrow();
        assertThat(job.url()).startsWith("https://himalayas.app/companies/acme/jobs/");
        assertThat(job.location()).isEqualTo("Remoto · Brasil");
        assertThat(job.description()).startsWith("Fonte: Himalayas");
        assertThat(job.expiresOn()).isAfter(today);
        assertThat(job.logo()).isEqualTo("https://cdn-images.himalayas.app/acme-logo");
    }

    @Test
    void himalayasDropsExpiredAndForeignJobs() {
        assertThat(HimalayasJobBoard.toJob(json.readTree("""
                {"title":"Java","companyName":"Acme","locationRestrictions":["Brazil"],"description":"Java",
                 "pubDate":1798070400,"expiryDate":1797638400,
                 "applicationLink":"https://himalayas.app/companies/acme/jobs/java"}"""), today)).isEmpty();
        assertThat(HimalayasJobBoard.toJob(json.readTree("""
                {"title":"Java","companyName":"Acme","locationRestrictions":["Spain"],"description":"Java",
                 "pubDate":1798070400,"expiryDate":1800652800,
                 "applicationLink":"https://himalayas.app/companies/acme/jobs/java"}"""), today)).isEmpty();
    }

    @Test
    void atsLocationEligibility() {
        assertThat(AtsJobBoard.isEligible("Brazil (Remote)")).isTrue();
        assertThat(AtsJobBoard.isEligible("São Paulo, Brazil")).isTrue();
        assertThat(AtsJobBoard.isEligible("Remoto")).isTrue();
        assertThat(AtsJobBoard.isEligible("Remote - Toronto")).isFalse();
        assertThat(AtsJobBoard.isEligible("Bogota")).isFalse();
    }

    @Test
    void atsTechnologyDoesNotMatchSubstringOfAnotherWord() throws Exception {
        var catalog = JobsConfig.readCatalog(json);
        assertThat(AtsJobBoard.matchesAny("JavaScript Developer", List.of("Java"), catalog)).isFalse();
        assertThat(AtsJobBoard.matchesAny("Java Developer", List.of("Java"), catalog)).isTrue();
        assertThat(AtsJobBoard.matchesAny("Google Cloud Engineer, good communication", List.of("Go"), catalog))
                .isFalse();
        assertThat(AtsJobBoard.matchesAny("Backend Engineer (Go)", List.of("Go"), catalog)).isTrue();
        assertThat(AtsJobBoard.matchesAny("We write Golang services", List.of("Go"), catalog)).isTrue();
    }

    @Test
    void atsTechnologyMatchesKnownAliases() throws Exception {
        var catalog = JobsConfig.readCatalog(json);
        assertThat(AtsJobBoard.matchesAny("Experience with Postgres", List.of("PostgreSQL"), catalog)).isTrue();
        assertThat(AtsJobBoard.matchesAny("Deploys on k8s", List.of("Kubernetes"), catalog)).isTrue();
        assertThat(AtsJobBoard.matchesAny("Microservices architecture", List.of("Microsserviços"), catalog))
                .isTrue();
        assertThat(AtsJobBoard.matchesAny("Microsserviços e filas", List.of("Microsserviços"), catalog)).isTrue();
    }

    @Test
    void atsJobEntersByAliasAndStaysOutBySubstring() throws Exception {
        var catalog = JobsConfig.readCatalog(json);
        var lever = AtsJobBoard.COMPANIES.stream()
                .filter(company -> company.toString().contains("ciandt")).findFirst().orElseThrow();
        var postgres = json.readTree("""
                {"text":"Backend Developer","hostedUrl":"https://jobs.lever.co/ciandt/1",
                 "descriptionPlain":"APIs with Postgres and k8s","categories":{"location":"Brazil"},
                 "createdAt":1798070400000}""");
        assertThat(AtsJobBoard.toJob(lever, postgres, List.of("PostgreSQL"), catalog)).isPresent();
        var javascript = json.readTree("""
                {"text":"JavaScript Developer","hostedUrl":"https://jobs.lever.co/ciandt/2",
                 "descriptionPlain":"React and Google Cloud, good English","categories":{"location":"Brazil"},
                 "createdAt":1798070400000}""");
        assertThat(AtsJobBoard.toJob(lever, javascript, List.of("Java", "Go"), catalog)).isEmpty();
    }

    @Test
    void leverLogoComesFromTheCompanyPage() {
        String html = "<img src=\"https://lever-client-logos.s3.amazonaws.com/ciandt-logo.png\" alt=\"CI&T\">"
                + "<img src=\"https://mau.com/x.png\">";
        assertThat(AtsJobBoard.leverLogoIn(html))
                .isEqualTo("https://lever-client-logos.s3.amazonaws.com/ciandt-logo.png");
        assertThat(AtsJobBoard.leverLogoIn("<img src=\"https://lever-client-logos.s3.amazonaws.com.mau.com/x.png\">"))
                .isEmpty();
    }

    @Test
    void curatedCompaniesCoverTheThreeAts() {
        assertThat(AtsJobBoard.COMPANIES).hasSize(9);
        assertThat(List.of("vtex", "ciandt", "nubank"))
                .allMatch(slug -> AtsJobBoard.COMPANIES.stream().anyMatch(company -> company.toString().contains(slug)));
    }
}
