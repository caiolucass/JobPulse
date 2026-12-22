package br.com.radar.assistant.domain;

import java.util.Optional;

/** Uma IA que escreve textos. */
public interface TextGenerator {

    /** Vazio quando nenhuma IA foi configurada. */
    Optional<String> model();

    /** @throws TextGenerationException com a causa que o app sabe explicar */
    GeneratedText generate(String prompt);
}
