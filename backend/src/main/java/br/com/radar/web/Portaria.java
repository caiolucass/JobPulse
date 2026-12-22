package br.com.radar.web;

import br.com.radar.RadarProps;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.UUID;
import java.nio.charset.StandardCharsets;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Primeira barreira: tamanho do pedido e quantidade por endereço, antes de abrir sessão ou banco. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class Portaria extends OncePerRequestFilter {
    private static final long MAX_CORPO = 4_500_000;
    private static final Duration JANELA = Duration.ofMinutes(5);
    private final Limites limites;
    private final RadarProps props;

    Portaria(Limites limites, RadarProps props) {
        this.limites = limites;
        this.props = props;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest q, HttpServletResponse r, FilterChain c) throws ServletException, IOException {
        if (q.getContentLengthLong() > MAX_CORPO) {
            negar(r, 413, "grande");
            return;
        }
        String de = quem(q), p = q.getRequestURI();
        try {
            limites.usar("ip:" + de, props.limiteIp(), JANELA);
            // Login, descadastro e tarefa diária não exigem sessão: aperto maior.
            if (p.startsWith("/api/entrar") || p.startsWith("/api/volta") || p.startsWith("/api/cancelar") || p.startsWith("/api/cron")) limites.usar("porta:" + de, Math.max(1, props.limiteIp() / 15), JANELA);
        } catch (Erro e) {
            r.setHeader("Retry-After", "300");
            negar(r, 429, "limite");
            return;
        }
        c.doFilter(q, r);
    }

    /** A Vercel preenche x-real-ip e descarta o que o visitante mandar. O endereço vira um resumo: não fica guardado. */
    private static String quem(HttpServletRequest q) {
        String ip = q.getHeader("x-real-ip");
        return UUID.nameUUIDFromBytes((ip == null ? q.getRemoteAddr() : ip).getBytes(StandardCharsets.UTF_8)).toString();
    }

    private static void negar(HttpServletResponse r, int status, String codigo) throws IOException {
        r.setStatus(status);
        r.setContentType("application/json");
        r.getWriter().write("{\"erro\":\"" + codigo + "\"}");
    }
}
