package br.com.radar.jobs.infrastructure;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.TechnologyCatalog;
import java.util.ArrayList;
import java.util.List;

/**
 * Para portais em inglês: "Desenvolvedor Java Sênior" não acha nada neles, mas "Java" acha.
 * Recebe o cargo e, depois de uma quebra de linha, as tecnologias do perfil.
 *
 * <p>A ordem é a da pessoa: a tecnologia do cargo vem primeiro e nunca é expulsa pelo
 * limite de termos. As do perfil complementam depois, na ordem em que ela as escreveu;
 * cargo que já cita tecnologia não busca outra linguagem só porque ela está no perfil.
 * Sem tecnologia nenhuma, a fonte é pulada (e não conta como busca no funil).
 */
class TechnologyJobBoard implements JobBoard {

    private static final int MAX_TERMS = 4;

    private final JobBoard source;
    private final TechnologyCatalog catalog;

    TechnologyJobBoard(JobBoard source, TechnologyCatalog catalog) {
        this.source = source;
        this.catalog = catalog;
    }

    @Override
    public List<Job> search(String title) {
        List<String> technologies = terms(title);
        return technologies.isEmpty() ? List.of() : source.search(String.join(",", technologies));
    }

    @Override
    public boolean searchesDescriptions() {
        return true;
    }

    @Override
    public boolean willSearch(String title) {
        return !terms(title).isEmpty();
    }

    private List<String> terms(String title) {
        String[] parts = (title == null ? "" : title).split("\n", 2);
        List<String> fromTitle = catalog.findInOrderOfAppearance(parts[0]);
        List<String> fromProfile = parts.length > 1
                ? catalog.findInOrderOfAppearance(parts[1])
                : List.of();
        List<String> terms = new ArrayList<>(fromTitle);
        for (String technology : fromProfile) {
            if (terms.contains(technology)) {
                continue;
            }
            // Cargo genérico: as tecnologias do perfil são a busca, na ordem da pessoa.
            // Cargo com tecnologia: o perfil só complementa, sem outra linguagem.
            if (fromTitle.isEmpty() || !catalog.isLanguage(technology)) {
                terms.add(technology);
            }
        }
        return terms.stream().limit(MAX_TERMS).toList();
    }
}
