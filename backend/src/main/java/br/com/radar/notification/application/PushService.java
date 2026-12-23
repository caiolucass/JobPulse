package br.com.radar.notification.application;

import br.com.radar.identity.domain.SessionsEnded;
import br.com.radar.notification.domain.PushDeliveryException;
import br.com.radar.notification.domain.PushMessage;
import br.com.radar.notification.domain.PushSender;
import br.com.radar.notification.domain.PushSender.Result;
import br.com.radar.notification.domain.PushSubscription;
import br.com.radar.notification.domain.PushSubscriptionRepository;
import java.util.UUID;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

/** Aparelhos que recebem notificação e o envio para eles. */
@Service
public class PushService {

    private static final PushMessage TEST = new PushMessage("Funcionou", "É por aqui que chegam as vagas compatíveis com você.", "avisos");

    private final PushSubscriptionRepository subscriptions;
    private final PushSender sender;
    private final NotificationCenterService center;

    PushService(PushSubscriptionRepository subscriptions, PushSender sender, NotificationCenterService center) {
        this.subscriptions = subscriptions;
        this.sender = sender;
        this.center = center;
    }

    public byte[] publicKey() {
        return sender.publicKey();
    }

    /** @throws IllegalArgumentException quando o endereço não é de um serviço de push */
    public void subscribe(UUID userId, PushSubscription subscription) {
        if (!sender.accepts(subscription.endpoint())) {
            throw new IllegalArgumentException("Serviço de push desconhecido");
        }
        subscriptions.save(userId, subscription);
    }

    public void unsubscribe(UUID userId, String endpoint) {
        subscriptions.delete(userId, endpoint);
    }

    public void sendTest(UUID userId) {
        sendToAll(userId, TEST);
        center.record(userId, TEST.title(), TEST.body(), TEST.route());
    }

    @EventListener
    void forgetDevices(SessionsEnded event) {
        subscriptions.deleteAll(event.userId());
    }

    /** Basta um aparelho receber. Os que cancelaram no navegador são esquecidos. */
    void sendToAll(UUID userId, PushMessage message) {
        boolean delivered = false;
        for (PushSubscription subscription : subscriptions.findByUser(userId)) {
            Result result = sender.send(subscription, message);
            delivered |= result == Result.DELIVERED;
            if (result == Result.SUBSCRIPTION_GONE) {
                subscriptions.delete(userId, subscription.endpoint());
            }
        }
        if (!delivered) {
            throw new PushDeliveryException();
        }
    }
}
