package br.com.radar.jobs.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** As vagas acompanhadas por uma conta e o perfil usado para buscá-las. */
public interface JobRepository {

    SearchProfile findProfile(UUID userId);

    Set<String> findJobIds(UUID userId);

    /** Cargo e empresa das vagas já guardadas: a mesma vaga em outra fonte não entra de novo. */
    default List<JobIdentity> findJobIdentities(UUID userId) {
        return List.of();
    }

    void add(UUID userId, Job job, Instant foundAt);

    /** Vaga já guardada sem logotipo ganha o que a fonte passou a mandar. */
    default void fillLogo(UUID userId, Job job) {}

    void addMatchAlert(UUID userId, Job job, Instant foundAt);

    /** Remove vaga expirada ainda não enviada, como pede a fonte. Devolve quantas saíram. */
    int removeExpired(UUID userId, LocalDate today);

    /** Vagas que a busca automática avisou desde então, ainda não lidas nem arquivadas. */
    List<Job> findUnreadMatches(UUID userId, Instant since);
}
