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
        CircuitBreaker breaker = registry.circuitBreaker(service.getRawAuthority());
        try {
            return breaker.executeSupplier(request);
        } catch (CallNotPermittedException e) {
            return JsonHttpClient.Response.none();
        }
    }
}
