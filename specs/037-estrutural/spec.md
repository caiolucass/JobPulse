# 037 — Estrutural (topo mobile, cookie, login, funil/etapas)

Ataca os quatro pendentes estruturais da spec 036, com spec do agente
UI/UX e restrições do analista/pen-tester. Sem PR nesta passada.

1. **Topo mobile em uma linha:** marca + idioma. Atalhos (Instalar,
   Cores, Trocar conta, Sair) saem do topo no celular — já vivem
   rotulados em Ajustes, a um toque pela navegação inferior. Idioma
   sem bandeira no mobile; wordmark volta em 320 px (só some com texto
   grande ou na página pública estreita). Desktop/sidebar intactos.
2. **Cookie no fluxo:** aviso de cookies necessários não é portão de
   consentimento, então não flutua sobre a ação. Sai o portal/fixed/
   recuo; a faixa fica no fim do conteúdo (app) e do cartão (login),
   botão secundário. Interseção zero com qualquer interativo.
3. **Login mobile:** hero vira faixa escura compacta (frase + radar
   pequeno), sem eyebrow/apoio/CTA-âncora redundante. Sem reordenar o
   DOM. Botão do provedor acima da dobra em 360×740, sem dispensar o
   cookie. Desktop intacto.
4. **Etapas:** stepper de 5 pontos (feito ✓ / atual / futura) com
   trilha; Arquivar é saída separada ("Arquivar vaga"), e vaga
   arquivada mostra faixa explicando como voltar. Valores gravados e
   `aria-pressed` intactos.
5. **Cartão:** anel só para nota; sem nota, chip quadrado "em comum"
   (forma + rótulo distinguem, legenda do cabeçalho morre). Etapa da
   vaga em pílula na linha de ações, sem altura nova.
6. **Funil:** vistas (Todas/Favoritas) segmentadas, etapas com barra
   proporcional no desktop, Arquivadas tracejada como saída. Nomes,
   contagens e regra "etapa vazia some" intactos.

Aceitação: topo mobile ≤3,5rem; cookie sem interseção; Google
visível sem rolar em 360×740 com cookie presente; 5 pontos de etapa
numa linha em 320 px; 44 px/320 px/teclado/contraste mantidos.
