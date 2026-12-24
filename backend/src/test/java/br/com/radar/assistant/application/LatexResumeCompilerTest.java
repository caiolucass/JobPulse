package br.com.radar.assistant.application;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;

class LatexResumeCompilerTest {

    private static final String LATEX = """
            % Currículo gerado pelo JobPulse a partir do Markdown conferido contra o cv.md.
            \\documentclass[11pt,a4paper]{article}
            \\usepackage[T1]{fontenc}
            \\usepackage{lmodern}
            \\usepackage[hidelinks,unicode=true]{hyperref}
            \\hypersetup{pdftitle={Currículo de Ana},pdfauthor={Ana},pdfsubject={Currículo},pdfkeywords={currículo, CV}}
            \\ifdefined\\pdfgentounicode\\pdfgentounicode=1\\fi
            \\pagestyle{empty}
            \\begin{document}
            {\\LARGE\\bfseries Ana Souza}\\par
            \\section*{Experiência}
            Desenvolvedora Java com Spring Boot: reduziu o tempo de resposta em 40\\%.
            \\end{document}
            """;

    private final LatexResumeCompiler compiler = new LatexResumeCompiler((name, limit, window) -> {});

    @Test
    void compilaDeVerdadeComFonteEmbutidaEMetadados() throws Exception {
        Assumptions.assumeTrue(Files.isExecutable(Path.of("/usr/bin/pdflatex")), "pdflatex não instalado");
        byte[] pdf = compiler.compile(UUID.randomUUID(), LATEX);
        assertTrue(pdf.length > 1_000);
        assertEquals("%PDF", new String(pdf, 0, 4, StandardCharsets.US_ASCII));
        String raw = new String(pdf, StandardCharsets.ISO_8859_1);
        assertTrue(raw.contains("/FontFile"), "fonte embutida no PDF");
        assertTrue(raw.contains("Ana"), "autor nos metadados");
    }

    @Test
    void terceiraCompilacaoSimultaneaEsperaVez() throws Exception {
        Path lento = Files.createTempFile("pdflatex-lento", ".sh");
        Files.writeString(lento, "#!/bin/sh\nsleep 2\n");
        assertTrue(lento.toFile().setExecutable(true));
        var ocupado = new LatexResumeCompiler((name, limit, window) -> {}, lento.toString());
        try (var pool = Executors.newFixedThreadPool(2)) {
            var um = pool.submit(() -> ocupado.compile(UUID.randomUUID(), LATEX));
            var dois = pool.submit(() -> ocupado.compile(UUID.randomUUID(), LATEX));
            Thread.sleep(400); // as duas vagas de compilação ocupadas
            assertEquals("latex_failed",
                    assertThrows(LatexResumeCompiler.LatexCompileException.class,
                            () -> ocupado.compile(UUID.randomUUID(), LATEX)).code());
            // As duas primeiras terminam (sem PDF do motor falso: latex_failed).
            for (var futuro : java.util.List.of(um, dois)) {
                var erro = assertThrows(java.util.concurrent.ExecutionException.class,
                        () -> futuro.get(30, TimeUnit.SECONDS));
                assertTrue(erro.getCause() instanceof LatexResumeCompiler.LatexCompileException);
            }
        } finally {
            Files.deleteIfExists(lento);
        }
    }

    @Test
    void recusaDocumentoQueNaoVeioDoAppOuComComandoPerigoso() {
        assertEquals("invalid_latex",
                assertThrows(LatexResumeCompiler.LatexCompileException.class,
                        () -> compiler.compile(UUID.randomUUID(), "\\documentclass{article}\\begin{document}x\\end{document}"))
                        .code());
        assertEquals("invalid_latex",
                assertThrows(LatexResumeCompiler.LatexCompileException.class,
                        () -> compiler.compile(UUID.randomUUID(), LATEX.replace("Ana Souza", "\\input{/etc/passwd}")))
                        .code());
        assertEquals("invalid_latex",
                assertThrows(LatexResumeCompiler.LatexCompileException.class,
                        () -> compiler.compile(UUID.randomUUID(), LATEX.replace("Ana Souza", "\\write18{rm -rf /}")))
                        .code());
        // Comando seguido de número também é o comando: \openout15 abre arquivo.
        assertEquals("invalid_latex",
                assertThrows(LatexResumeCompiler.LatexCompileException.class,
                        () -> compiler.compile(UUID.randomUUID(), LATEX.replace("Ana Souza", "\\openout15=saida.txt")))
                        .code());
    }
}
