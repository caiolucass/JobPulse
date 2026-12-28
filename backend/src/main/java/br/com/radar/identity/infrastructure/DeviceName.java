package br.com.radar.identity.infrastructure;

import java.util.LinkedHashMap;
import java.util.Map;

/** "Chrome, Windows": o bastante para reconhecer um acesso, sem guardar o texto inteiro do navegador. */
public final class DeviceName {

    private static final Map<String, String> BROWSERS = ordered("Edg/", "Edge", "OPR/", "Opera", "Firefox/", "Firefox", "Chrome/", "Chrome", "Safari/", "Safari");
    private static final Map<String, String> SYSTEMS = ordered("Android", "Android", "iPhone", "iPhone", "iPad", "iPad", "Windows", "Windows", "Mac OS X", "Mac", "Linux", "Linux");

    private DeviceName() {}

    public static String from(String userAgent) {
        String text = userAgent == null ? "" : userAgent;
        return find(BROWSERS, text, "Navegador") + ", " + find(SYSTEMS, text, "outro sistema");
    }

    private static String find(Map<String, String> names, String text, String fallback) {
        return names.entrySet().stream().filter(entry -> text.contains(entry.getKey())).map(Map.Entry::getValue).findFirst().orElse(fallback);
    }

    /** A ordem importa: o Edge também se apresenta como Chrome. */
    private static Map<String, String> ordered(String... pairs) {
        Map<String, String> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            map.put(pairs[i], pairs[i + 1]);
        }
        return map;
    }
}
