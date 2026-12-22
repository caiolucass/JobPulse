package br.com.radar.jobs.domain;

import java.util.List;

/** Todos os portais em que o app procura vagas novas. */
public record JobBoards(List<JobBoard> all) {

    public JobBoards {
        all = List.copyOf(all);
    }
}
