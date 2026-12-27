package br.com.radar.notification.domain;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;

/**
 * O que a pessoa quer receber e a que horas, no fuso dela.
 * Sem linha guardada vale o padrão, que é o comportamento de antes:
 * vaga compatível ligada, currículo pronto e resumo desligados, 8h em São Paulo.
 */
public record NotificationPreferences(
        boolean matchedJobs,
        boolean resumeReady,
        boolean dailySummary,
        int digestHour,
        String timezone,
        LocalDate lastDigestOn) {

    public static final int DEFAULT_HOUR = 8;
    public static final String DEFAULT_TIMEZONE = "America/Sao_Paulo";

    public static NotificationPreferences defaults() {
        return new NotificationPreferences(true, false, false, DEFAULT_HOUR, DEFAULT_TIMEZONE, null);
    }

    public NotificationPreferences withLastDigestOn(LocalDate date) {
        return new NotificationPreferences(matchedJobs, resumeReady, dailySummary, digestHour, timezone, date);
    }

    /** Algum tipo que a rodada diária entrega está ligado. */
    public boolean wantsDigest() {
        return matchedJobs || dailySummary;
    }

    /** Desde quando procurar vaga para a central de quem não ligou canal nenhum. */
    public Instant digestSince(Instant now) {
        if (lastDigestOn == null) {
            return now.minus(java.time.Duration.ofDays(2));
        }
        return lastDigestOn.atStartOfDay(zone()).toInstant();
    }

    public LocalDate localDate(Instant now) {
        return now.atZone(zone()).toLocalDate();
    }

    /**
     * A rodada desta pessoa está na hora: dia útil no fuso dela, já passou da
     * hora escolhida e ainda não rodou hoje. Quem nunca rodou roda na próxima
     * chamada, para o primeiro resumo não esperar o dia seguinte.
     */
    public boolean isDue(Instant now) {
        if (lastDigestOn == null) {
            return true;
        }
        return isDueStrict(now);
    }

    /**
     * Janela prometida no consentimento do WhatsApp: dia útil e hora
     * escolhida valem também para a primeira rodada, porque mensagem paga
     * não sai à noite nem no fim de semana.
     */
    public boolean isDueStrict(Instant now) {
        ZonedDateTime local = now.atZone(zone());
        if (local.getDayOfWeek() == DayOfWeek.SATURDAY || local.getDayOfWeek() == DayOfWeek.SUNDAY) {
            return false;
        }
        return (lastDigestOn == null || !lastDigestOn.equals(local.toLocalDate())) && local.getHour() >= digestHour;
    }

    private ZoneId zone() {
        try {
            return ZoneId.of(timezone);
        } catch (RuntimeException e) {
            return ZoneId.of(DEFAULT_TIMEZONE);
        }
    }
}
