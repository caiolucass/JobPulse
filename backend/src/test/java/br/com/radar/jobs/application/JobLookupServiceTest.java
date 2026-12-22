package br.com.radar.jobs.application;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.jobs.domain.JobIdentity;
import java.util.List;
import org.junit.jupiter.api.Test;

class JobLookupServiceTest {

    private static final JobIdentity WANTED = new JobIdentity("desenvolvedor java senior", "acme");

    @Test
    void findsTheSameJobIgnoringAccentsAndCase() {
        var service = new JobLookupService(title -> List.of(
                job("https://a.gupy.io/1", "Desenvolvedor Java Pleno", "Acme"),
                job("https://a.gupy.io/2", "Desenvolvedor Java Sênior", "Acme Brasil"),
                job("https://a.gupy.io/3", "Desenvolvedor Java Sênior", "Outra")));
        assertThat(service.find(WANTED)).map(Job::url).hasValue("https://a.gupy.io/2");
    }

    @Test
    void prefersNothingOverTheWrongJob() {
        var service = new JobLookupService(title -> List.of(
                job("https://a.gupy.io/1", "Analista de Dados", "Acme"),
                job("https://a.gupy.io/2", "Desenvolvedor Java Sênior", "Acmex"),
                job("https://a.gupy.io/3", "Desenvolvedor Java Sênior", "")));
        assertThat(service.find(WANTED)).isEmpty();
    }

    @Test
    void anUnavailableBoardIsNotAnError() {
        var service = new JobLookupService(title -> {
            throw new JobBoardUnavailableException("Gupy", 503);
        });
        assertThat(service.find(WANTED)).isEmpty();
    }

    private static Job job(String url, String title, String company) {
        return new Job(url, title, company, "Remoto", null, "Java", "");
    }
}
