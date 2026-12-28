package br.com.radar.notification.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import br.com.radar.notification.domain.PushSubscription;
import org.junit.jupiter.api.Test;

class JdbcPushSubscriptionRepositoryTest {

    @Test
    void plainLengthSumsKeysAndEndpoint() {
        assertThat(JdbcPushSubscriptionRepository.plainLength(0))
                .isEqualTo(PushSubscription.PUBLIC_KEY_BYTES + PushSubscription.AUTH_SECRET_BYTES);
        assertThat(JdbcPushSubscriptionRepository.plainLength(1000))
                .isEqualTo(PushSubscription.PUBLIC_KEY_BYTES + PushSubscription.AUTH_SECRET_BYTES + 1000);
    }

    @Test
    void plainLengthRefusesOverflowInsteadOfWrapping() {
        assertThatThrownBy(() -> JdbcPushSubscriptionRepository.plainLength(Integer.MAX_VALUE))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> JdbcPushSubscriptionRepository.plainLength(-1))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
