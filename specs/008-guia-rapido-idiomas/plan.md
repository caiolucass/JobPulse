# Plano

- Preferência `language` no mesmo cookie das cores (vazio = PT-BR, `en`).
- `frontend/src/application/i18n.js`: `t(textoPt)` com dicionários EN por área
  em `locales/`; sem tradução, cai no PT-BR. `lang` da página acompanha.
- `LanguageSelect` (PT-BR | EN, `aria-pressed`) na barra, nas telas de
  entrada e em Ajustes.
- Datas/horas/nota/cumprimento pelo idioma em `ui/formatting.js`.
- `GuidePage` em `#guia`, no menu e por link na entrada, abrindo também sem
  login; índice com âncoras e seções nos dois idiomas.
- Testes de tela: trocar idioma na entrada e no app, preferência salva,
  guia nos dois idiomas e sem login.
