package br.com.radar.shared.http;

import io.github.resilience4j.circuitbreaker.CallNotPermittedException;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import java.net.URI;
import java.time.Duration;
import java.util.function.Predicate;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Um disjuntor por serviço. Quando metade das últimas chamadas falha, para de chamar por um tempo:
 * o app responde na hora, e o serviço ganha fôlego para voltar.
 */
class ServiceCircuitBreakers {

    private static final Logger log = LoggerFactory.getLogger(ServiceCircuitBreakers.class);
    private static final int CALLS_OBSERVED = 10;
    private static final int CALLS_BEFORE_OPENING = 5;
    private static final int TRIAL_CALLS = 2;

    private final CircuitBreakerRegistry registry;

    /** @param isFailure 4xx não conta: o serviço está de pé, o pedido é que estava errado */
    ServiceCircuitBreakers(Duration openFor, Predicate<JsonHttpClient.Response> isFailure) {
        registry = CircuitBreakerRegistry.of(CircuitBreakerConfig.custom()
                .slidingWindowSize(CALLS_OBSERVED)
                .minimumNumberOfCalls(CALLS_BEFORE_OPENING)
                .failureRateThreshold(50)
                .waitDurationInOpenState(openFor)
                .permittedNumberOfCallsInHalfOpenState(TRIAL_CALLS)
                .recordResult(result -> isFailure.test((JsonHttpClient.Response) result))
                .build());
        registry.getEventPublisher().onEntryAdded(added -> added.getAddedEntry().getEventPublisher()
                .onStateTransition(event -> log.warn("Disjuntor de {}: {}", event.getCircuitBreakerName(), event.getStateTransition())));
    }

    JsonHttpClient.Response call(URI service, Supplier<JsonHttpClient.Response> request) {
        CircuitBreaker breaker = registry.circuitBreaker(nameOf(service));
        try {
            return breaker.executeSupplier(request);
        } catch (CallNotPermittedException e) {
            return JsonHttpClient.Response.none();
        }
    }

    /**
     * O serviço é o endereço mais o primeiro pedaço do caminho: o mesmo servidor pode abrigar
     * serviços diferentes (o MCP e as páginas do Jobicy, por exemplo), e a falha de um não
     * pode calar o outro. Endereços de push de um mesmo provedor compartilham esse pedaço.
     */
    private static String nameOf(URI service) {
        String path = service.getRawPath();
        int secondSlash = path == null ? -1 : path.indexOf('/', 1);
        String firstPart = path == null || path.isEmpty() ? "" : secondSlash < 0 ? path : path.substring(0, secondSlash);
        return service.getRawAuthority() + firstPart;
    }
}
