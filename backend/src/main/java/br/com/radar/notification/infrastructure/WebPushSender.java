package br.com.radar.notification.infrastructure;

import br.com.radar.notification.domain.PushMessage;
import br.com.radar.notification.domain.PushSender;
import br.com.radar.notification.domain.PushSubscription;
import br.com.radar.shared.config.AppProperties;
import br.com.radar.shared.http.JsonHttpClient;
import java.net.URI;
import java.security.GeneralSecurityException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/** Web Push: o mesmo padrão no Chrome, Edge, Firefox e Safari. */
@Component
class WebPushSender implements PushSender {

    private static final Logger log = LoggerFactory.getLogger(WebPushSender.class);
    private static final Duration TIMEOUT = Duration.ofSeconds(15);
    private static final Duration KEEP_FOR = Duration.ofDays(1);
    private static final Duration AUTHORIZATION_VALIDITY = Duration.ofHours(12);
    private static final int MAX_TEXT = 300;
    private static final int NOT_FOUND = 404;
    private static final int GONE = 410;

    private final JsonHttpClient http;
    private final JsonMapper json;
    private final ServerIdentityStore identity;
    private final PushProperties properties;
    private final String appUrl;

    WebPushSender(JsonHttpClient http, JsonMapper json, ServerIdentityStore identity, PushProperties properties, AppProperties app) {
        this.http = http;
        this.json = json;
        this.identity = identity;
        this.properties = properties;
        this.appUrl = app.url();
    }

    @Override
    public byte[] publicKey() {
        return identity.get().publicKey();
    }

    @Override
    public boolean accepts(String endpoint) {
        try {
            URI uri = URI.create(endpoint);
            return uri.getRawUserInfo() == null && properties.allowedOrigins().matcher(originOf(uri)).matches();
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    @Override
    public Result send(PushSubscription subscription, PushMessage message) {
        URI endpoint = URI.create(subscription.endpoint());
        try {
            byte[] content = json.writeValueAsBytes(new PushMessage(shorten(message.title()), shorten(message.body()), message.route()));
            Map<String, String> headers = Map.of(
                    "authorization", identity.get().authorization(originOf(endpoint), appUrl, Instant.now().plus(AUTHORIZATION_VALIDITY)),
                    "content-encoding", "aes128gcm",
                    "ttl", String.valueOf(KEEP_FOR.toSeconds()));
            return resultOf(http.postBytes(endpoint, TIMEOUT, headers, WebPushEncryption.encrypt(content, subscription)));
        } catch (GeneralSecurityException e) {
            log.warn("Chave de aparelho inválida: {}", e.getClass().getSimpleName());
            return Result.SUBSCRIPTION_GONE;
        }
    }

    private static Result resultOf(JsonHttpClient.Response response) {
        if (response.isSuccess()) {
            return Result.DELIVERED;
        }
        log.warn("Serviço de push respondeu {}", response.status());
        return response.status() == NOT_FOUND || response.status() == GONE ? Result.SUBSCRIPTION_GONE : Result.FAILED;
    }

    private static String originOf(URI uri) {
        return uri.getScheme() + "://" + uri.getRawAuthority();
    }

    /** O serviço recusa mensagens com mais de 4 KB. */
    private static String shorten(String text) {
        return text.length() > MAX_TEXT ? text.substring(0, MAX_TEXT - 1) + "…" : text;
    }
}
