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

    /**
     * Este termo vira busca de verdade neste portal. Fonte pulada (ex.: portal de
     * descrição sem tecnologia nenhuma para procurar) não é busca e não entra no funil.
     */
    default boolean willSearch(String title) {
        return true;
    }
}
