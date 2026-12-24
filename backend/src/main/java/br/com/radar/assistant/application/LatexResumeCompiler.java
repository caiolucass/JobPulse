package br.com.radar.assistant.application;

import br.com.radar.shared.security.RateLimiter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * Compila o currículo em LaTeX no próprio servidor: o PDF entregue é o PDF do
 * LaTeX gerado do Markdown conferido, também no app online. Só aceita o
 * documento que o app gera, compila isolado em pasta temporária, sem shell e
 * sem ler arquivo de fora, com tempo e tamanho limitados. O currículo não vai
 * para nenhum serviço externo.
 */
@Service
public class LatexResumeCompiler {

    static final int MAX_LATEX = 200_000;
    static final int MAX_PDF = 10 * 1024 * 1024;
    private static final int DAILY_LIMIT = 60;
    private static final Duration TIMEOUT = Duration.ofSeconds(60);
    private static final String MARKER = "% Currículo gerado pelo JobPulse";
    // Defesa em profundidade: o documento do app nunca usa estes comandos.
    // Sem \b no fim: \write18 é o comando \write seguido do número, e \b não
    // casa entre letra e dígito. Comando do TeX só tem letras, então basta
    // exigir que o próximo caractere não seja letra.
    private static final Pattern FORBIDDEN = Pattern.compile(
            "\\\\(input|include|openin|openout|write|read|catcode|def|let|csname|expandafter|immediate|special|pdfobj|pdfliteral)(?![a-zA-Z])");

    // No máximo duas compilações ao mesmo tempo: cada uma é um processo
    // externo pesado, e pedidos paralelos não podem saturar o container.
    private final Semaphore compilando = new Semaphore(2);
    private final RateLimiter rateLimiter;
    private final String pdflatex;

    // Com dois construtores, o Spring precisa saber qual usar; sem isto ele
    // procura um construtor padrão e o contexto inteiro não sobe.
    @Autowired
    LatexResumeCompiler(RateLimiter rateLimiter) {
        this(rateLimiter, System.getenv().getOrDefault("PDFLATEX_PATH", "pdflatex"));
    }

    LatexResumeCompiler(RateLimiter rateLimiter, String pdflatex) {
        this.rateLimiter = rateLimiter;
        this.pdflatex = pdflatex;
    }

    public byte[] compile(UUID userId, String latex) {
        if (latex == null || latex.isBlank() || latex.length() > MAX_LATEX
                || !latex.startsWith(MARKER) || !latex.contains("\\begin{document}")
                || !latex.contains("\\end{document}") || FORBIDDEN.matcher(latex).find()) {
            throw new LatexCompileException("invalid_latex");
        }
        if (!compilando.tryAcquire()) {
            throw new LatexCompileException("latex_failed");
        }
        try {
            return compileNow(userId, latex);
        } finally {
            compilando.release();
        }
    }

    private byte[] compileNow(UUID userId, String latex) {
        String day = LocalDate.now(ZoneOffset.UTC).toString();
        rateLimiter.consume("latex:" + userId + ":" + day, DAILY_LIMIT, Duration.ofDays(1));
        Path dir = null;
        try {
            dir = Files.createTempDirectory("jobpulse-latex-");
            Files.writeString(dir.resolve("curriculo.tex"), latex, StandardCharsets.UTF_8);
            runPdflatex(dir);
            runPdflatex(dir); // segunda passada: links e referências do hyperref
            Path pdf = dir.resolve("curriculo.pdf");
            if (!Files.exists(pdf) || Files.size(pdf) == 0 || Files.size(pdf) > MAX_PDF) {
                throw new LatexCompileException("latex_failed");
            }
            byte[] bytes = Files.readAllBytes(pdf);
            if (bytes.length < 5 || bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F') {
                throw new LatexCompileException("latex_failed");
            }
            return bytes;
        } catch (IOException e) {
            throw new LatexCompileException("latex_failed");
        } finally {
            deleteQuietly(dir);
        }
    }

    private void runPdflatex(Path dir) throws IOException {
        ProcessBuilder builder = new ProcessBuilder(List.of(
                pdflatex,
                "-interaction=nonstopmode",
                "-halt-on-error",
                "-no-shell-escape",
                "-output-directory", dir.toString(),
                dir.resolve("curriculo.tex").toString()));
        builder.directory(dir.toFile());
        builder.redirectErrorStream(true);
        builder.redirectOutput(dir.resolve("pdflatex.log").toFile());
        var env = builder.environment();
        env.clear();
        env.put("PATH", "/usr/local/bin:/usr/bin:/bin");
        env.put("HOME", dir.toString());
        env.put("TEXMFOUTPUT", dir.toString());
        env.put("TEXMFVAR", dir.resolve("texmf-var").toString());
        env.put("TEXMFCONFIG", dir.resolve("texmf-config").toString());
        // Paranoid: não lê nem grava fora da pasta temporária e da árvore do TeX.
        env.put("openin_any", "p");
        env.put("openout_any", "p");
        env.put("shell_escape", "f");
        Process process = builder.start();
        try {
            if (!process.waitFor(TIMEOUT.toSeconds(), TimeUnit.SECONDS)) {
                process.destroyForcibly();
                throw new LatexCompileException("latex_failed");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            process.destroyForcibly();
            throw new LatexCompileException("latex_failed");
        }
        if (process.exitValue() != 0) {
            throw new LatexCompileException("latex_failed");
        }
    }

    private static void deleteQuietly(Path dir) {
        if (dir == null) return;
        try (var paths = Files.walk(dir)) {
            paths.sorted(Comparator.reverseOrder()).forEach(path -> {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException ignored) {
                    // pasta temporária: o sistema limpa depois
                }
            });
        } catch (IOException ignored) {
            // idem
        }
    }

    public static class LatexCompileException extends RuntimeException {
        private final String code;

        LatexCompileException(String code) {
            super(code);
            this.code = code;
        }

        public String code() {
            return code;
        }
    }
}
