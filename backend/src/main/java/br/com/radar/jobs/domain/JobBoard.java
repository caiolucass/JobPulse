package br.com.radar.jobs.domain;

import java.util.List;

/** Um portal de vagas. */
public interface JobBoard {

    /** @throws JobBoardUnavailableException quando o portal não responde como esperado */
    List<Job> search(String title);

    /** O portal devolve qualquer vaga que cite o termo na descrição, e não só no cargo. */
    default boolean searchesDescriptions() {
        return false;
    }
}
