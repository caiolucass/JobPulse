package br.com.radar.jobs.application;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.JobBoardUnavailableException;
import br.com.radar.jobs.domain.JobIdentity;
import java.util.Comparator;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Acha, no portal que o app pode ler, a mesma vaga que a pessoa viu em outro site. */
@Service
public class JobLookupService {

    private static final Logger log = LoggerFactory.getLogger(JobLookupService.class);

    private final JobBoard board;

    JobLookupService(JobBoard board) {
        this.board = board;
    }

    /** Vazio quando não há uma vaga claramente igual: é melhor faltar do que preencher com a vaga errada. */
    public Optional<Job> find(JobIdentity wanted) {
        try {
            return board.search(wanted.title()).stream()
                    .filter(job -> wanted.isSameAs(new JobIdentity(job.title(), job.company())))
                    .max(Comparator.comparingDouble(job -> wanted.titleSimilarity(job.title())));
        } catch (JobBoardUnavailableException e) {
            log.warn("Consulta falhou: {}", e.getMessage());
            return Optional.empty();
        }
    }
}
