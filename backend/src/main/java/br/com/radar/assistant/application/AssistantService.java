package br.com.radar.assistant.application;

import br.com.radar.assistant.domain.GeneratedText;
import br.com.radar.assistant.domain.TextGenerator;
import br.com.radar.shared.security.RateLimiter;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AssistantService {

    private final TextGenerator generator;
    private final RateLimiter rateLimiter;
    private final int dailyLimit;
    private final int globalDailyLimit;

    AssistantService(TextGenerator generator, RateLimiter rateLimiter, @Value("${radar.assistant.daily-limit}") int dailyLimit,
            @Value("${radar.assistant.global-daily-limit}") int globalDailyLimit) {
        this.generator = generator;
        this.rateLimiter = rateLimiter;
        this.dailyLimit = dailyLimit;
        this.globalDailyLimit = Math.max(dailyLimit, globalDailyLimit);
    }

    public Optional<String> model() {
        return generator.model();
    }

    public GeneratedText ask(UUID userId, String prompt) {
        String day = LocalDate.now(ZoneOffset.UTC).toString();
        rateLimiter.consume("assistant:" + userId + ":" + day, dailyLimit, Duration.ofDays(1));
        rateLimiter.consume("assistant:all:" + day, globalDailyLimit, Duration.ofDays(1));
        return generator.generate(prompt);
    }
}
