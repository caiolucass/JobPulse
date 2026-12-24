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
                 "description":"<p>Java e Spring</p>","pubDate":1798070400,"expiryDate":1800652800,
                 "applicationLink":"https://himalayas.app/companies/acme/jobs/senior-java?utm_source=api"}"""), today).orElseThrow();
        assertThat(job.url()).startsWith("https://himalayas.app/companies/acme/jobs/");
        assertThat(job.location()).isEqualTo("Remoto · Brasil");
        assertThat(job.description()).startsWith("Fonte: Himalayas");
        assertThat(job.expiresOn()).isAfter(today);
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
    void curatedCompaniesCoverTheThreeAts() {
        assertThat(AtsJobBoard.COMPANIES).hasSize(9);
        assertThat(List.of("vtex", "ciandt", "nubank"))
                .allMatch(slug -> AtsJobBoard.COMPANIES.stream().anyMatch(company -> company.toString().contains(slug)));
    }
}
