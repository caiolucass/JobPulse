package br.com.radar.identity.infrastructure;

import br.com.radar.identity.domain.AccessPolicy;
import br.com.radar.identity.domain.AllowedEmailRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Espelha os e-mails da reserva (menos o dono) na lista do app, na subida.
 *
 * <p>Quem entrou pela configuração continua entrando pela reserva enquanto ela existir; com a cópia no
 * banco, o dono pode enxugar a reserva para só o e-mail dele e passar a gerenciar essas pessoas pelo
 * painel, sem ninguém perder acesso no caminho. Idempotente: quem já está na lista não muda.
 */
@Component
class BootstrapAccessSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapAccessSeeder.class);

    private final AccessPolicy accessPolicy;
    private final AllowedEmailRepository stored;

    BootstrapAccessSeeder(AccessPolicy accessPolicy, AllowedEmailRepository stored) {
        this.accessPolicy = accessPolicy;
        this.stored = stored;
    }

    @Override
    public void run(ApplicationArguments args) {
        accessPolicy.owner().ifPresent(owner -> {
            int mirrored = 0;
            for (String email : accessPolicy.bootstrapEmails()) {
                if (!email.equals(owner) && stored.add(email, owner)) {
                    mirrored++;
                }
            }
            if (mirrored > 0) {
                log.info("E-mails da reserva espelhados na lista do app: {}", mirrored);
            }
        });
    }
}
