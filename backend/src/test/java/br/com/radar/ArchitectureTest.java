package br.com.radar;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/** A direção das dependências é regra do projeto: o domínio não conhece quem o usa. */
class ArchitectureTest {

    private static final Path SOURCES = Path.of("src/main/java/br/com/radar");

    @Test
    void domainDependsOnlyOnJavaAndOnOtherDomains() throws IOException {
        assertThat(importsOf("domain")).allMatch(line -> line.matches("import (static )?(java\\.|br\\.com\\.radar\\.\\w+\\.domain\\.).*"));
    }

    @Test
    void applicationDoesNotKnowInfrastructureNorControllers() throws IOException {
        assertThat(importsOf("application")).noneMatch(line -> line.matches("import br\\.com\\.radar\\.(?!shared)\\w+\\.(infrastructure|web)\\..*"));
    }

    private static List<String> importsOf(String layer) throws IOException {
        try (Stream<Path> files = Files.walk(SOURCES)) {
            List<Path> selected = files.filter(file -> file.getParent().endsWith(layer) && file.toString().endsWith(".java")).toList();
            assertThat(selected).isNotEmpty();
            return selected.stream().flatMap(ArchitectureTest::lines).filter(line -> line.startsWith("import ")).toList();
        }
    }

    private static Stream<String> lines(Path file) {
        try {
            return Files.readAllLines(file).stream();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
