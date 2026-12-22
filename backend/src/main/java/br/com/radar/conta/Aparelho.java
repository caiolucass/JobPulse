package br.com.radar.conta;

/** "Chrome no Windows": o bastante para a pessoa reconhecer um acesso, sem guardar o texto inteiro do navegador. */
final class Aparelho {
    private Aparelho() {}

    static String nome(String ua) {
        String s = ua == null ? "" : ua;
        String nav = s.contains("Edg/") ? "Edge" : s.contains("OPR/") ? "Opera" : s.contains("Firefox/") ? "Firefox" : s.contains("Chrome/") ? "Chrome" : s.contains("Safari/") ? "Safari" : "Navegador";
        String so = s.contains("Android") ? "Android" : s.contains("iPhone") ? "iPhone" : s.contains("iPad") ? "iPad" : s.contains("Windows") ? "Windows" : s.contains("Mac OS X") ? "Mac" : s.contains("Linux") ? "Linux" : "outro sistema";
        return nav + ", " + so;
    }
}
