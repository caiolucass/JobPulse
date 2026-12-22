package br.com.radar.jobs.infrastructure;

import br.com.radar.jobs.domain.Job;
import br.com.radar.jobs.domain.JobBoard;
import br.com.radar.jobs.domain.TechnologyCatalog;
import java.util.List;

/**
 * Para portais em inglês: "Desenvolvedor Java Sênior" não acha nada neles, mas "Java" acha.
 * Cargo que não cita tecnologia não é buscado.
 */
class TechnologyJobBoard implements JobBoard {

    private final JobBoard source;
    private final TechnologyCatalog catalog;

    TechnologyJobBoard(JobBoard source, TechnologyCatalog catalog) {
        this.source = source;
        this.catalog = catalog;
    }

    @Override
    public List<Job> search(String title) {
        List<String> technologies = catalog.findIn(title);
        return technologies.isEmpty() ? List.of() : source.search(String.join(",", technologies));
    }

    @Override
    public boolean searchesDescriptions() {
        return true;
    }
}
