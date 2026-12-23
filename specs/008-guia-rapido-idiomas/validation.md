# Validação

- `npm run lint` — limpo.
- `npm run format:check` — limpo após prettier nos arquivos novos.
- `npm run build` — ok (aviso pré-existente de chunk > 500 kB).
- `npm run test:ui` — 71 testes, todos verdes, incluindo 2 novos:
  idioma na entrada + guia sem login + escolha salva após recarregar;
  menu e guia em inglês dentro do app.
- Acessibilidade (axe) pegou e corrigiu: rótulo do botão de idioma
  (`EN — English`) e alvo de toque do link do guia na entrada.
- Dicionários conferidos por script: 594 chaves únicas PT→EN, sem
  divergência de redação entre frentes após unificar "Enviada".
