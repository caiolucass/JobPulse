package br.com.radar.email;

import br.com.radar.RadarProps;
import br.com.radar.conta.Usuarios.Conta;
import br.com.radar.vagas.Rodada.Compativel;
import br.com.radar.web.Erro;
import br.com.radar.web.Http;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/** Envia pelo Resend, sempre para o e-mail da própria conta. */
@Component
public class Correio {
    private static final int MAX = 15;
    private final Http http;
    private final RadarProps props;

    Correio(Http http, RadarProps props) {
        this.http = http;
        this.props = props;
    }

    public void teste(Conta c) {
        enviar(c, "Teste do Radar de vagas", "<h1 style=\"font-size:22px\">Funcionou</h1><p>É por aqui que chegam as vagas compatíveis com você.</p>", "Funcionou. É por aqui que chegam as vagas compatíveis com você.", null);
    }

    public void vagas(Conta c, List<Compativel> todas) {
        int n = todas.size();
        var primeira = todas.getFirst().vaga();
        String assunto = n == 1 ? "Vaga compatível: " + primeira.cargo() + ", " + primeira.empresa() : n + " vagas compatíveis com você";
        var l = todas.stream().limit(MAX).toList();
        String html = "<h1 style=\"font-size:22px;margin:0 0 16px\">" + (n == 1 ? "Uma vaga compatível com você" : assunto) + "</h1>"
            + l.stream().map(Correio::cartao).collect(Collectors.joining())
            + (n > MAX ? "<p>E mais " + (n - MAX) + " no app.</p>" : "")
            + "<p><a href=\"" + props.appUrl() + "/\" style=\"display:inline-block;background:#00a86b;color:#04140d;font-weight:bold;padding:12px 20px;border-radius:10px;text-decoration:none\">Abrir o Radar</a></p>";
        String texto = assunto + "\n\n" + l.stream().map(x -> x.vaga().cargo() + "\n" + lugar(x) + "\nEm comum: " + String.join(", ", x.comuns()) + "\n" + x.vaga().url()).collect(Collectors.joining("\n\n")) + "\n\nVer no app: " + props.appUrl() + "/";
        // Mesma lista, mesma chave: o Resend não entrega duas vezes se o pedido se repetir.
        String chave = UUID.nameUUIDFromBytes((c.id() + todas.stream().map(x -> x.vaga().url()).collect(Collectors.joining(" "))).getBytes(StandardCharsets.UTF_8)).toString();
        enviar(c, assunto, html, texto, chave);
    }

    private static String cartao(Compativel x) {
        return "<div style=\"border:1px solid #d5dfda;border-radius:12px;padding:14px 16px;margin:0 0 10px\"><a href=\"" + esc(x.vaga().url()) + "\" style=\"font-weight:bold;font-size:17px;color:#00603d\">" + esc(x.vaga().cargo()) + "</a><br>" + esc(lugar(x)) + "<br><span style=\"font-size:14px;color:#46564e\">Em comum: " + esc(String.join(", ", x.comuns())) + "</span></div>";
    }

    private static String lugar(Compativel x) {
        return Stream.of(x.vaga().empresa(), x.vaga().local()).filter(s -> !s.isBlank()).collect(Collectors.joining(" · "));
    }

    private static String esc(String s) {
        return HtmlUtils.htmlEscape(s, "UTF-8");
    }

    private void enviar(Conta c, String assunto, String html, String texto, String chave) {
        if (!props.email().pronto()) throw new Erro(HttpStatus.SERVICE_UNAVAILABLE, "email_config");
        String sair = props.appUrl() + "/api/cancelar?t=" + c.descadastro(), por = "Você recebe este e-mail porque ligou os avisos no Radar de vagas.";
        String linha = assunto.replaceAll("[\\r\\n]+", " ");
        Map<String, Object> corpo = Map.of(
            "from", props.email().remetente(), "to", List.of(c.email()), "subject", linha.length() > 200 ? linha.substring(0, 200) : linha,
            "html", "<div style=\"font:16px/1.5 Arial,sans-serif;color:#04140d;max-width:600px\">" + html + "<p style=\"font-size:13px;color:#46564e;margin-top:28px\">" + por + " <a href=\"" + sair + "\">Parar de receber</a></p></div>",
            "text", texto + "\n\n" + por + "\nParar de receber: " + sair,
            "headers", Map.of("List-Unsubscribe", "<" + sair + ">", "List-Unsubscribe-Post", "List-Unsubscribe=One-Click"));
        Map<String, String> cab = new HashMap<>(Map.of("authorization", "Bearer " + props.email().chave().strip()));
        if (chave != null) cab.put("idempotency-key", chave);
        int s = http.pedir(URI.create(props.email().url()), Duration.ofSeconds(20), cab, corpo).status();
        if (s / 100 != 2) throw new Erro(HttpStatus.BAD_GATEWAY, s == 403 ? "email_remetente" : "email_falhou");
    }
}
