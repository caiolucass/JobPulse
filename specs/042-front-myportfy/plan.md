# 042 — Plano

1. Tokens e fontes: camada final em `frontend/src/ui/app.css`
   remapeando as variáveis (menta/darkBlue/cinzas da referência) e
   Montserrat/Open Sans variáveis self-hosted (latin + latin-ext,
   OFL), removendo a Inter da frente 041.
2. Shell: navbar branca no topo no desktop (sticky), topo fino +
   menu inferior no celular; conteúdo na largura útil (88rem).
3. Componentes na gramática da referência: botões e campos pill
   (borda 2px), cartões brancos borda `#dddddd` sobre `#efefef`,
   funil em pills, login com formulário centrado e painel darkBlue.
4. Estrela amarela: `aria-pressed` emitido pelo `FavoriteButton`
   (era a causa do destaque sumido) + preenchimento `#ffc107` com
   contorno e brilho; filtro Favoritas sempre visível.
5. Testes de design/geometria atualizados para a nova composição;
   suítes design/entrada/acessibilidade/app/layout/motion/agentes
   verdes; capturas conferidas uma a uma.
6. Só local: commit na branch atual, sem push/PR até aprovação.
