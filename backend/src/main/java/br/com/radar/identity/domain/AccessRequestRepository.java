package br.com.radar.identity.domain;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AccessRequestRepository {

    boolean hasPending(String email);

    /** Recusado desde este instante: pedir de novo não cria pedido novo. */
    boolean wasRejectedSince(String email, Instant since);

    int countPending();

    /** Falso quando já havia um pendente do mesmo e-mail. */
    boolean add(String name, String email, String reason);

    List<AccessRequest> findPending(int limit);

    Optional<AccessRequest> findPendingById(UUID id);

    /** Falso quando o pedido não estava mais pendente. */
    boolean decide(UUID id, boolean approved);
}
