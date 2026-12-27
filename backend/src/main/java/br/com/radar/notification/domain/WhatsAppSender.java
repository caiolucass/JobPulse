package br.com.radar.notification.domain;

/** Envio pela plataforma oficial. Sem configuração no servidor, o canal fica desligado. */
public interface WhatsAppSender {

    boolean isConfigured();

    /** Código que prova que o número é da pessoa, antes de qualquer aviso. */
    void sendVerification(String phone, String code);

    /** Uma mensagem por rodada: quantas vagas e os títulos, sem repetir vaga já avisada. */
    void sendMatches(String phone, int count, String titles);

    void sendSummary(String phone);
}
