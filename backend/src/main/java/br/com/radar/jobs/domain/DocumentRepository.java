package br.com.radar.jobs.domain;

import java.util.Optional;
import java.util.UUID;

/** Itens que o app sincroniza, guardados como JSON. */
public interface DocumentRepository {

    /** content: objeto JSON com os itens. next: último caminho da página, se houver mais. */
    record Page(String content, Optional<String> next) {}

    Page findAfter(UUID userId, String path);

    Optional<String> find(UUID userId, DocumentPath path);

    void save(UUID userId, DocumentPath path, String json);

    void delete(UUID userId, DocumentPath path);

    int count(UUID userId);
}
