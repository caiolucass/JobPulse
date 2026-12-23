# 0006 — System design documentado no repositório

- **Estado:** Aceito — [PR #28](https://github.com/caiolucass/JobPulse/pull/28) aprovado e publicado na `main` (22/12/2026); o quadro visual no FigJam está em revisão no [PR #35](https://github.com/caiolucass/JobPulse/pull/35)
- **Relacionado:** [AGENTS.md](../../AGENTS.md), `specs/`

## Contexto

Como o JobPulse funciona por dentro — telas, servidor, banco, Redis, kit, avisos, publicação — estava espalhado entre código, `AGENTS.md` e especificações. Quem chega novo, pessoa ou assistente, precisava montar o desenho na cabeça lendo tudo. Faltava um mapa único, e também um registro honesto dos pontos fracos encontrados e das propostas esperando decisão do dono.

Havia ainda a ideia de desenhar isso no Figma. Na época do PR #28 o conector do Figma ainda não estava ligado à conta, então o desenho nasceu onde o projeto já vive; o quadro no FigJam veio depois e está em revisão no PR #35.

## Decisão

- O system design (o desenho de como o sistema se organiza) mora no repositório, em `docs/system-design.md`, com diagramas em Mermaid: visão geral, camadas da tela, fluxos principais e navegação.
- O documento descreve o sistema como ele é hoje, separa o que é fato do que é proposta, e lista os gaps encontrados para o dono decidir. Proposta não é apresentada como decisão tomada.
- O quadro visual no FigJam complementa o documento, sem substituí-lo: quando quadro e documento divergirem do código, o código vence e os dois devem ser corrigidos.
- Junto do documento, dois ajustes pequenos de navegação e linguagem entraram no mesmo PR: a marca no topo virou atalho para as vagas e um texto de Ajustes perdeu o jargão.

## Alternativas consideradas

- **Esperar o Figma:** o mapa continuaria faltando enquanto a autorização não vem, e o desenho ficaria fora do histórico do código.
- **Documentar só no `AGENTS.md`:** ele é regra de trabalho para assistentes, não mapa do sistema para qualquer pessoa ler.

## Consequências

- Quem chega entende o sistema em uma leitura, e mudança de arquitetura passa a atualizar o mapa junto.
- O documento pode ficar velho se ninguém atualizar; por isso ele entra no mesmo fluxo de revisão do código.
- Publicado no PR #28: `docs/system-design.md` está na `main`, com os diagramas em Mermaid que o GitHub desenha sozinho.
