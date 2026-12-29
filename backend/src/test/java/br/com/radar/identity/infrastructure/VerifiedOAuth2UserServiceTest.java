package br.com.radar.identity.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class VerifiedOAuth2UserServiceTest {

    private final JsonMapper mapper = JsonMapper.builder().build();

    @Test
    void soValeEmailPrimarioVerificado() throws Exception {
        var body = mapper.readTree("""
                [{"email":"publico@exemplo.com","primary":false,"verified":true},
                 {"email":"principal@exemplo.com","primary":true,"verified":true}]""");
        assertThat(VerifiedOAuth2UserService.verifiedPrimaryEmail(body)).isEqualTo("principal@exemplo.com");
    }

    @Test
    void primarioNaoVerificadoNaoVale() throws Exception {
        var body = mapper.readTree("""
                [{"email":"principal@exemplo.com","primary":true,"verified":false}]""");
        assertThat(VerifiedOAuth2UserService.verifiedPrimaryEmail(body)).isNull();
        assertThat(VerifiedOAuth2UserService.verifiedPrimaryEmail(null)).isNull();
    }
}
