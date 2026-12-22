package br.com.radar.assistant.web;

import br.com.radar.assistant.application.AssistantService;
import br.com.radar.assistant.domain.GeneratedText;
import br.com.radar.assistant.domain.TextGenerationException;
import br.com.radar.identity.domain.User;
import br.com.radar.identity.web.CurrentUser;
import br.com.radar.shared.web.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AssistantController {

    record PromptRequest(String prompt) {}

    private static final int MAX_PROMPT = 200_000;

    private final AssistantService assistant;

    AssistantController(AssistantService assistant) {
        this.assistant = assistant;
    }

    @PostMapping("/api/assistant")
    GeneratedText ask(@CurrentUser User user, @RequestBody PromptRequest request) {
        if (assistant.model().isEmpty()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "ai_not_configured");
        }
        if (!StringUtils.hasText(request.prompt()) || request.prompt().length() > MAX_PROMPT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "invalid_prompt");
        }
        try {
            return assistant.ask(user.id(), request.prompt());
        } catch (TextGenerationException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, code(e.reason()));
        }
    }

    private static String code(TextGenerationException.Reason reason) {
        return switch (reason) {
            case INVALID_KEY -> "ai_invalid_key";
            case UNKNOWN_MODEL -> "ai_unknown_model";
            case NO_CREDIT -> "ai_no_credit";
            case RATE_LIMITED -> "rate_limited";
            case EMPTY -> "empty_completion";
            case UNAVAILABLE -> "ai_unavailable";
        };
    }
}
