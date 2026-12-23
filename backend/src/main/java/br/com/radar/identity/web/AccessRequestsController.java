package br.com.radar.identity.web;

import br.com.radar.identity.application.AccessRequestService;
import br.com.radar.identity.application.AccessService.Entry;
import br.com.radar.identity.domain.AccessRequest;
import br.com.radar.identity.domain.User;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Pedir acesso (sem login) e decidir pedidos (só o dono, conferido no serviço).
 *
 * <p>A resposta de quem pede é sempre a mesma, para não revelar quem já tem acesso.
 */
@RestController
class AccessRequestsController {

    /** website é o campo armadilha: gente não vê nem preenche. */
    record NewRequest(String name, String email, String reason, String website) {}

    record Received(String status) {}

    private static final Received RECEIVED = new Received("received");

    private final AccessRequestService requests;

    AccessRequestsController(AccessRequestService requests) {
        this.requests = requests;
    }

    @PostMapping("/api/access-requests")
    @ResponseStatus(HttpStatus.ACCEPTED)
    Received request(@RequestBody(required = false) NewRequest body) {
        if (body == null) {
            requests.request(null, null, null, null);
        } else {
            requests.request(body.name(), body.email(), body.reason(), body.website());
        }
        return RECEIVED;
    }

    @GetMapping("/api/account/access-requests")
    List<AccessRequest> pending(@CurrentUser User user) {
        return requests.pending(user);
    }

    @PostMapping("/api/account/access-requests/{id}/approve")
    Entry approve(@CurrentUser User user, @PathVariable UUID id) {
        return requests.approve(user, id);
    }

    @PostMapping("/api/account/access-requests/{id}/reject")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reject(@CurrentUser User user, @PathVariable UUID id) {
        requests.reject(user, id);
    }
}
