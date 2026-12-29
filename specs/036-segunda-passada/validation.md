# 036 — Validação (autoavaliação honesta)

Evidência: capturas em `~/workspace/jobpulse-front-zero-capturas5/`
(login-mobile, vagas-320, vagas-texto-grande-320, tutorial
desktop/mobile/dark, admin desktop/dark, instalar desktop/dark,
logo detalhe claro/dark, guia EN).

- 1 ✓ cookie 62 px de altura no celular, texto em 2 linhas + Entendi
  ao lado; z-index 30 e some com diálogo aberto (tutorial sem cookie
  na frente). Login-mobile (390×844): seletor Google/E-mail/GitHub
  inteiro acima da barra. Vagas-320 (320×700, sem rolar): filtros e
  1º cartão inteiro acima da barra (cartão termina em 562 px, barra
  começa em 566 px). Preço: em ≤360 px os atalhos do topo ficam só
  com ícone (nome acessível mantido; rótulo volta com texto grande),
  a legenda do cartão some e o rótulo "Ordenar" sai (select mantém
  nome acessível).
- 2 ✓ "Passo 2 de 5" + progresso 1–5 + título sem número, tudo
  coerente; um botão primário por passo, sem link concorrente.
- 3 ✓ selo 32 px + nome limpo na barra/sidebar/rodapé; pulso verde
  legível no selo em claro e dark (detalhe em escala 3×); sem
  rabisco sobre o P. Em 320 px, só o selo de 44 px.
- 4 ✓ admin desktop empilhado como mobile (quem, motivo, data,
  Aprovar/Recusar juntos), card compacto de 36 rem, sem faixa vazia.
  Dark de admin, instalar e tutorial capturados.
- Extras ✓ GuideFlow EN sem vazamento ("Senior Java Developer ·
  Example Company"); índice do guia sem "(LaTeX)"; estrela só com
  nome mutável; nav inferior com piso de 12 px (medido em gg/320);
  "3 vagas na lista" × "2 vagas combinam com o seu perfil".

Testes: lint e build limpos; design + entrada + accessibility +
fluxos (30) e app (47) verdes.

Nota honesta pós-passada: 8,7 (reavaliação era 8,2). Não é 10.
Pendentes estruturais: topo mobile (atalhos ainda disputam a barra;
em 320 px viram só ícone), funil/etapas sem redesenho, login
estrutural (hero + cartão não cabem numa tela de celular — o CTA de
entrada fica abaixo da dobra) e cookie ainda sobrepõe o conteúdo
abaixo da dobra até ser dispensado.
