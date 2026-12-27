package br.com.radar.notification.domain;

import java.util.Optional;

/** Número no formato que a plataforma aceita: só dígitos, com código do país. */
public final class WhatsAppPhone {

    private WhatsAppPhone() {}

    /**
     * Aceita o que a pessoa digita: com ou sem +55, espaços, parênteses e traço.
     * Sem código do país, assume Brasil (10 ou 11 dígitos). Celular brasileiro
     * precisa do 9 na frente; fixo não recebe WhatsApp.
     */
    public static Optional<String> normalize(String raw) {
        if (raw == null) {
            return Optional.empty();
        }
        boolean explicitCountry = raw.strip().startsWith("+");
        String digits = raw.replaceAll("\\D", "");
        if (digits.startsWith("00")) {
            digits = digits.substring(2);
            explicitCountry = true;
        }
        if (!explicitCountry && (digits.length() == 10 || digits.length() == 11)) {
            digits = "55" + digits;
        }
        if (digits.length() < 12 || digits.length() > 15 || digits.startsWith("0")) {
            return Optional.empty();
        }
        if (digits.startsWith("55")) {
            // Brasil: 55 + DDD (11–99) + celular de 9 dígitos começando com 9.
            if (digits.length() != 13 || digits.charAt(2) == '0' || digits.charAt(4) != '9') {
                return Optional.empty();
            }
        }
        return Optional.of(digits);
    }

    /** Para a tela: mostra só o fim, para a pessoa reconhecer o próprio número. */
    public static String masked(String phone) {
        if (phone == null || phone.length() < 4) {
            return "";
        }
        String last = phone.substring(phone.length() - 4);
        return phone.startsWith("55") && phone.length() == 13 ? "+55 •• •••••-" + last : "•••" + last;
    }
}
