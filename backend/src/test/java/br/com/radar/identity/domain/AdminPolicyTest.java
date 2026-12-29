package br.com.radar.identity.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** Spec 038: entrada aberta; só o dono é administrador. */
class AdminPolicyTest {

    @Test
    void adminEmailWinsAndIsNormalized() {
        var policy = new AdminPolicy(" Ana@Exemplo.com ", List.of("bia@exemplo.com"));
        assertThat(policy.isAdmin("ana@exemplo.com")).isTrue();
        assertThat(policy.isAdmin("bia@exemplo.com")).isFalse();
        assertThat(policy.role("ana@exemplo.com")).isEqualTo("admin");
        assertThat(policy.role("novo@exemplo.com")).isEqualTo("user");
    }

    @Test
    void withoutAdminEmailFirstLegacyEmailIsOwnerAndRestAreCommonUsers() {
        var policy = new AdminPolicy("", List.of("Ana@Exemplo.com", "bia@exemplo.com"));
        assertThat(policy.isOwner("ana@exemplo.com")).isTrue();
        assertThat(policy.isAdmin("bia@exemplo.com")).isFalse();
        assertThat(policy.owner()).contains("ana@exemplo.com");
    }

    @Test
    void withoutAnyConfigurationNobodyIsAdmin() {
        var policy = new AdminPolicy(null, List.of());
        assertThat(policy.owner()).isEmpty();
        assertThat(policy.isAdmin("ana@exemplo.com")).isFalse();
        assertThat(policy.role("ana@exemplo.com")).isEqualTo("user");
    }

    @Test
    void sessionValidityNoLongerDependsOnAnyList() {
        var policy = new AdminPolicy("ana@exemplo.com", List.of());
        var user = new User(UUID.randomUUID(), "novo@exemplo.com", Instant.parse("2026-01-01T00:00:00Z"),
                new User.DigestSubscription(false, Optional.empty(), UUID.randomUUID()));
        Instant signedIn = Instant.parse("2026-01-02T00:00:00Z");
        assertThat(policy.isSessionValid(user, signedIn, signedIn.plusSeconds(60))).isTrue();
        assertThat(policy.isSessionValid(user, signedIn, signedIn.plusSeconds(31L * 24 * 3600))).isFalse();
        assertThat(policy.isSessionValid(user, Instant.parse("2025-12-31T00:00:00Z"), signedIn)).isFalse();
    }
}
