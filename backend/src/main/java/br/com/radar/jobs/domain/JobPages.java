package br.com.radar.jobs.domain;

import java.util.Optional;

/** Lê o anúncio de uma vaga a partir do link que a pessoa colou. */
public interface JobPages {

    /** Vazio quando o site não é um dos conhecidos ou o anúncio não traz os dados. */
    Optional<Job> read(String url);
}
