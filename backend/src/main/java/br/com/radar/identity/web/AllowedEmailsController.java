package br.com.radar.identity.web;

import br.com.radar.identity.application.AccessService;
import br.com.radar.identity.application.AccessService.Entry;
import br.com.radar.identity.domain.User;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Gestão da lista de e-mails liberados. Só o dono passa daqui; o serviço confere. */
@RestController
@RequestMapping("/api/account/allowed-emails")
class AllowedEmailsController {

    record NewEmail(String email) {}

    private final AccessService access;

    AllowedEmailsController(AccessService access) {
        this.access = access;
    }

    @GetMapping
    List<Entry> list(@CurrentUser User user) {
        return access.list(user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Entry add(@CurrentUser User user, @RequestBody NewEmail body) {
        return access.add(user, body == null ? null : body.email());
    }

    @DeleteMapping("/{email}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@CurrentUser User user, @PathVariable String email) {
        access.remove(user, email);
    }
}
