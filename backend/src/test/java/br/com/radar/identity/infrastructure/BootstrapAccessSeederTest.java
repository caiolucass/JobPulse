package br.com.radar.identity.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.AllowedEmail;
import br.com.radar.identity.domain.AllowedEmailRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Quem estava só na reserva passa a constar na lista do app, para o dono gerenciar pelo painel. */
class BootstrapAccessSeederTest {

    @Test
    void mirrorsReserveEmailsExceptTheOwner() {
        var stored = new FakeRepository();
        var policy = new AccessPolicy(List.of("Ana@Exemplo.com", "bia@exemplo.com", "caio@exemplo.com"), stored);

        new BootstrapAccessSeeder(policy, stored).run(null);
        new BootstrapAccessSeeder(policy, stored).run(null);

        assertThat(stored.findAll()).extracting(AllowedEmail::email)
                .containsExactly("bia@exemplo.com", "caio@exemplo.com");
        assertThat(stored.findAll()).allMatch(allowed -> allowed.addedBy().equals("ana@exemplo.com"));
    }

    @Test
    void emptyReserveMirrorsNothing() {
        var stored = new FakeRepository();
        var policy = new AccessPolicy(List.of(), stored);

        new BootstrapAccessSeeder(policy, stored).run(null);

        assertThat(stored.findAll()).isEmpty();
    }

    private static class FakeRepository implements AllowedEmailRepository {
        private final List<AllowedEmail> emails = new ArrayList<>();

        @Override
        public boolean contains(String email) {
            return emails.stream().anyMatch(allowed -> allowed.email().equals(email));
        }

        @Override
        public List<AllowedEmail> findAll() {
            return List.copyOf(emails);
        }

        @Override
        public boolean add(String email, String addedBy) {
            if (contains(email)) {
                return false;
            }
            emails.add(new AllowedEmail(email, addedBy, Instant.now()));
            return true;
        }

        @Override
        public boolean remove(String email) {
            return emails.removeIf(allowed -> allowed.email().equals(email));
        }
    }
}
