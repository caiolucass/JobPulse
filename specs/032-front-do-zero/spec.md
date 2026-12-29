# 032 — Front do zero (design system novo)

Caio rejeitou o redesign da spec 031 ("muito ruim") e pediu tudo do zero,
com melhores práticas de frontend e UI/UX.

## Direção (agente UI/UX)
- Base neutra preto/branco/cinzas (70/20), roxo só ação/seleção/foco (7%),
  verde só combinação/sucesso/pulso da marca (3%). Tela lilás = errada.
- Uma ação principal por contexto; hierarquia antes de decoração;
  uma forma de separação por vez (borda OU sombra OU superfície).
- Referências de qualidade sem copiar: Linear, Stripe, Vercel/Geist,
  Apple HIG, Material 3. WCAG 2.2 AA, alvos 44px, foco visível.
- Shell: sidebar 248px no desktop, topbar + navegação inferior no mobile.
- Login: painel da marca preto + formulário neutro; provedores com mesmo peso.
- Chips de filtro selecionados em preto/branco; tabs com indicador roxo;
  segmented neutro; cards sem sombra em repouso, sem card dentro de card.

## Implementação
- `frontend/src/ui/app.css` reescrito do zero (sistema único, tokens
  semânticos claro/escuro/contraste), substituindo 5.156 linhas de camadas.
- JSX/lógica/comportamento preservados; logo 1 + ícone 5 mantidos;
  login Google/conta pessoal/GitHub mantido.
- Testes de design atualizados para o novo shell/tokens.
