# 009 — Perfil conversa com o career-ops

## Problema

O perfil do app (`config/perfil` na conta: currículo, cargos, tecnologias,
cidade, preferências) e os arquivos do career-ops (`cv.md`,
`config/profile.yml`) eram cópias separadas. A sincronização só trocava vagas;
trazer o currículo era manual, só na versão Claude, só o `cv.md` e só para o
rascunho. Atualizar um lado não refletia no outro, e a tela não dizia qual
cópia estava valendo.

## Requisitos

- R1. Com o kit ligado, salvar o perfil no app grava também no career-ops
  (`cv.md` e `config/profile.yml`, camada da pessoa), preservando o resto do
  `profile.yml`.
- R2. "Trazer do career-ops" traz currículo, cargos (`target_roles.primary`) e
  cidade (`candidate.location`) para o rascunho, para a pessoa revisar e salvar.
- R3. "Sincronizar" inclui o perfil: lado vazio recebe do outro; os dois lados
  diferentes não são sobrescritos em silêncio — a tela avisa e a pessoa escolhe
  em Currículo.
- R4. No site, onde o app não alcança os arquivos do computador, a tela de
  Currículo diz o que está valendo agora na busca e na análise e que a cópia da
  conta não se atualiza sozinha a partir do career-ops.
- R5. Nada disso edita a camada de sistema do career-ops nem expõe dado pessoal
  fora da conta e do computador da pessoa.
