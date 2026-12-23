# 0006 — System design documentado no repositório

- **Estado:** Proposto — [PR #28](https://github.com/caiolucass/JobPulse/pull/28) aberto, ainda não publicado (22/12/2026)
- **Relacionado:** [AGENTS.md](../../AGENTS.md), `specs/`

## Contexto

Como o JobPulse funciona por dentro — telas, servidor, banco, Redis, kit, avisos, publicação — estava espalhado entre código, `AGENTS.md` e especificações. Quem chega novo, pessoa ou assistente, precisava montar o desenho na cabeça lendo tudo. Faltava um mapa único, e também um registro honesto dos pontos fracos encontrados e das propostas esperando decisão do dono.

Havia ainda a ideia de desenhar isso no Figma. O conector do Figma não está ligado à conta (falta a autorização do dono), então o desenho precisa morar onde o projeto já vive.

## Decisão proposta

- O system design (o desenho de como o sistema se organiza) mora no repositório, em `docs/system-design.md`, com diagramas em Mermaid: visão geral, camadas da tela, fluxos principais e navegação.
- O documento descreve o sistema como ele é hoje, separa o que é fato do que é proposta, e lista os gaps encontrados para o dono decidir. Proposta não é apresentada como decisão tomada.
- Quando o Figma estiver ligado, os diagramas podem ser levados para lá; até lá, o documento no repositório é a fonte.
- Junto do documento, dois ajustes pequenos de navegação e linguagem entram no mesmo PR: a marca no topo vira atalho para as vagas e um texto de Ajustes perde o jargão.

## Alternativas consideradas

- **Esperar o Figma:** o mapa continuaria faltando enquanto a autorização não vem, e o desenho ficaria fora do histórico do código.
- **Documentar só no `AGENTS.md`:** ele é regra de trabalho para assistentes, não mapa do sistema para qualquer pessoa ler.

## Consequências

- Quem chega entende o sistema em uma leitura, e mudança de arquitetura passa a atualizar o mapa junto.
- O documento pode ficar velho se ninguém atualizar; por isso ele entra no mesmo fluxo de revisão do código.
- Enquanto o PR não for aprovado e publicado, não há `docs/system-design.md` na `main`.
