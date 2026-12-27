package br.com.radar.notification.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class NotificationPreferencesTest {

    // Segunda-feira, 2026-12-21. São Paulo está em UTC-3.
    private static final Instant MONDAY_10_UTC = Instant.parse("2026-12-21T10:00:00Z"); // 7h em São Paulo
    private static final Instant MONDAY_12_UTC = Instant.parse("2026-12-21T12:00:00Z"); // 9h em São Paulo

    private static NotificationPreferences at(int hour, String timezone, LocalDate lastDigestOn) {
        return new NotificationPreferences(true, false, false, hour, timezone, lastDigestOn);
    }

    @Test
    void defaultsKeepPreviousBehavior() {
        var preferences = NotificationPreferences.defaults();
        assertThat(preferences.matchedJobs()).isTrue();
        assertThat(preferences.resumeReady()).isFalse();
        assertThat(preferences.dailySummary()).isFalse();
        assertThat(preferences.digestHour()).isEqualTo(8);
        assertThat(preferences.timezone()).isEqualTo("America/Sao_Paulo");
    }

    @Test
    void firstDigestRunsOnNextCallButStrictWindowWaits() {
        assertThat(at(8, "America/Sao_Paulo", null).isDue(MONDAY_10_UTC)).isTrue();
        // A janela do WhatsApp (isDueStrict) espera dia útil e hora escolhida
        // mesmo na primeira rodada.
        assertThat(at(8, "America/Sao_Paulo", null).isDueStrict(MONDAY_10_UTC))
                .as("7h em São Paulo, antes das 8h escolhidas").isFalse();
        assertThat(at(8, "America/Sao_Paulo", null).isDueStrict(MONDAY_12_UTC)).isTrue();
        // Sábado, 2026-12-26, 12h UTC.
        assertThat(at(8, "America/Sao_Paulo", null)
                .isDueStrict(Instant.parse("2026-12-26T12:00:00Z"))).isFalse();
    }

    @Test
    void waitsForChosenHourInPersonsTimezone() {
        var preferences = at(8, "America/Sao_Paulo", LocalDate.of(2026, 12, 18));
        assertThat(preferences.isDue(MONDAY_10_UTC)).as("7h em São Paulo, antes das 8h escolhidas").isFalse();
        assertThat(preferences.isDue(MONDAY_12_UTC)).as("9h em São Paulo, depois das 8h escolhidas").isTrue();
    }

    @Test
    void sameInstantDiffersByTimezone() {
        // 12h UTC é 21h em Tóquio e 7h em Nova York.
        assertThat(at(8, "Asia/Tokyo", LocalDate.of(2026, 12, 18)).isDue(MONDAY_12_UTC)).isTrue();
        assertThat(at(8, "America/New_York", LocalDate.of(2026, 12, 18)).isDue(MONDAY_12_UTC)).isFalse();
    }

    @Test
    void doesNotRunTwiceSameLocalDayNorOnWeekend() {
        assertThat(at(8, "America/Sao_Paulo", LocalDate.of(2026, 12, 21)).isDue(MONDAY_12_UTC)).isFalse();
        // Sábado, 2026-12-26, 12h UTC.
        assertThat(at(8, "America/Sao_Paulo", LocalDate.of(2026, 12, 25))
                .isDue(Instant.parse("2026-12-26T12:00:00Z"))).isFalse();
    }

    @Test
    void unknownTimezoneFallsBackToDefault() {
        assertThat(at(8, "Marte/Olympus", LocalDate.of(2026, 12, 18)).isDue(MONDAY_12_UTC)).isTrue();
    }
}
