package br.com.radar.jobs.application;

import br.com.radar.jobs.domain.DocumentPath;
import br.com.radar.jobs.domain.DocumentRepository;
import br.com.radar.jobs.domain.Job;
import br.com.radar.shared.web.ApiException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Recebe e entrega os itens que o app sincroniza entre aparelhos. */
@Service
public class DocumentService {

    /** action: "save" ou "delete". */
    public record Change(String action, String path, JsonNode data) {}

    private static final int MAX_DOCUMENTS = 6000;
    private static final int MAX_DOCUMENT_CHARS = 300_000;

    private final DocumentRepository documents;
    private final JsonMapper json;

    DocumentService(DocumentRepository documents, JsonMapper json) {
        this.documents = documents;
        this.json = json;
    }

    public DocumentRepository.Page list(UUID userId, String after) {
        return documents.findAfter(userId, after);
    }

    /** Devolve quantas mudanças foram recusadas por não terem a forma esperada. */
    @Transactional
    public int applyAll(UUID userId, List<Change> changes) {
        int rejected = 0;
        for (Change change : changes) {
            if (!apply(userId, change)) {
                rejected++;
            }
        }
        if (documents.count(userId) > MAX_DOCUMENTS) {
            throw new ApiException(HttpStatus.INSUFFICIENT_STORAGE, "account_full");
        }
        return rejected;
    }

    private boolean apply(UUID userId, Change change) {
        Optional<DocumentPath> path = change == null ? Optional.empty() : DocumentPath.parse(change.path());
        if (path.isEmpty() || change.action() == null) {
            return false;
        }
        return switch (change.action()) {
            case "delete" -> {
                documents.delete(userId, path.get());
                yield true;
            }
            case "save" -> save(userId, path.get(), change.data());
            default -> false;
        };
    }

    private boolean save(UUID userId, DocumentPath path, JsonNode data) {
        if (data == null || !data.isObject() || (path.isJob() && !Job.isSafeUrl(data.path("url").asString("")))) {
            return false;
        }
        String content = json.writeValueAsString(data);
        // O PostgreSQL não guarda o caractere nulo em jsonb.
        if (content.length() > MAX_DOCUMENT_CHARS || content.contains("\\u0000")) {
            return false;
        }
        documents.save(userId, path, content);
        return true;
    }
}
