package br.com.radar.jobs.domain;

import java.util.List;

/** Um portal de vagas. */
public interface JobBoard {

    /** @throws JobBoardUnavailableException quando o portal não responde como esperado */
    List<Job> search(String title);
}
