package br.com.radar.jobs.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.radar.jobs.domain.JobBoard;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

/** A ordem dos termos é a prioridade da pessoa, não a ordem do catálogo. */
class TechnologyJobBoardTest {

    private final List<String> searches = new ArrayList<>();

    private JobBoard board() throws Exception {
        JobBoard source = terms -> {
            searches.add(terms);
            return List.of();
        };
        return new TechnologyJobBoard(source, JobsConfig.readCatalog(JsonMapper.builder().build()));
    }

    @Test
    void titleTechnologyComesFirstAndProfileOnlyComplementsWithoutOtherLanguage() throws Exception {
        JobBoard board = board();
        // Cargo cita Java: Python do perfil não é buscado; o resto complementa depois.
        board.search("Desenvolvedor Java\nPython, Spring, Kafka, Redis, Docker");
        assertThat(searches).containsExactly("Java,Spring,Kafka,Redis");
    }

    @Test
    void titleTechnologyIsNotPushedOutByProfileTechnologies() throws Exception {
        JobBoard board = board();
        // Na ordem do catálogo, Java/Kotlin/Spring/Quarkus expulsariam o Python do cargo.
        board.search("Desenvolvedor Python\nJava, Kotlin, Spring, Quarkus, AWS");
        assertThat(searches).containsExactly("Python,Spring,Quarkus,AWS");
    }

    @Test
    void genericTitleSearchesProfileTechnologiesInThePersonsOrder() throws Exception {
        JobBoard board = board();
        // Cargo genérico: vale a ordem escrita pela pessoa, a primeira não sai do limite.
        board.search("Desenvolvedor Backend\nPython, Java, Spring, Kafka, Redis");
        assertThat(searches).containsExactly("Python,Java,Spring,Kafka");
    }

    @Test
    void withoutAnyTechnologyTheBoardIsSkipped() throws Exception {
        JobBoard board = board();
        assertThat(board.willSearch("Desenvolvedor Backend\n")).isFalse();
        assertThat(board.willSearch("Desenvolvedor Backend")).isFalse();
        assertThat(board.search("Desenvolvedor Backend\n")).isEmpty();
        assertThat(searches).isEmpty();
        assertThat(board.willSearch("Desenvolvedor Java\n")).isTrue();
        assertThat(board.willSearch("Desenvolvedor Backend\nJava")).isTrue();
    }
}
