package br.com.radar.jobs.web;

import br.com.radar.identity.domain.User;
import br.com.radar.identity.web.CurrentUser;
import br.com.radar.jobs.application.DocumentService;
import br.com.radar.jobs.application.DocumentService.Change;
import br.com.radar.shared.security.RateLimiter;
import br.com.radar.shared.web.ApiException;
import com.fasterxml.jackson.annotation.JsonRawValue;
import java.time.Duration;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/documents")
class DocumentController {

    record ChangesRequest(List<Change> changes) {}

    record ChangesResponse(int rejected) {}

    record PageResponse(@JsonRawValue String documents, String next) {}

    private static final int MAX_CHANGES = 200;
    private static final int WRITES_PER_HOUR = 600;

    private final DocumentService documents;
    private final RateLimiter rateLimiter;

    DocumentController(DocumentService documents, RateLimiter rateLimiter) {
        this.documents = documents;
        this.rateLimiter = rateLimiter;
    }

    @GetMapping
    PageResponse list(@CurrentUser User user, @RequestParam(defaultValue = "") String after) {
        var page = documents.list(user.id(), after);
        return new PageResponse(page.content(), page.next().orElse(null));
    }

    @PostMapping
    ChangesResponse apply(@CurrentUser User user, @RequestBody ChangesRequest request) {
        rateLimiter.consume("write:" + user.id(), WRITES_PER_HOUR, Duration.ofHours(1));
        if (request.changes() == null || request.changes().size() > MAX_CHANGES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_changes");
        }
        return new ChangesResponse(documents.applyAll(user.id(), request.changes()));
    }
}
