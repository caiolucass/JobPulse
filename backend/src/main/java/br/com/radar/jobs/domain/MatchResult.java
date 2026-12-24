package br.com.radar.jobs.domain;

import java.util.List;
import java.util.Optional;

/**
 * O quanto uma vaga combina. foreignLanguage: linguagem pedida no título que a pessoa não tem.
 * matchesRole: sem tecnologia conhecida no perfil, o cargo da vaga é da área procurada.
 */
public record MatchResult(List<String> commonTechnologies, List<String> titleTechnologies,
        Optional<String> foreignLanguage, boolean matchesRole, boolean isMatch) {

    public boolean isRelevant() {
        return foreignLanguage.isEmpty() && (!commonTechnologies.isEmpty() || matchesRole);
    }

    /**
     * Para portal que busca na descrição inteira: entra quem cita tecnologia da pessoa
     * no cargo ou tem pelo menos duas em comum. O mínimo do perfil é do aviso
     * ("avisar a partir de quantas em comum"), não da entrada na lista; usá-lo aqui
     * deixava quem tem poucas tecnologias salvas sem vaga nenhuma dessas fontes.
     * O cargo genérico (matchesRole) não basta aqui: essas fontes nem são buscadas
     * sem tecnologia, e descrição cita tecnologia de passagem.
     */
    public boolean isStrongEnough() {
        return foreignLanguage.isEmpty()
                && (commonTechnologies.size() >= 2 || !titleTechnologies.isEmpty());
    }
}
