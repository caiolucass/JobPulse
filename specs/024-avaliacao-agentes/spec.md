# 024 — Avaliação dos agentes: correções e documentação

Passada dos três papéis (analista de requisitos, PO, UI/UX) sobre o JobPulse.
Avaliação completa, projeto documentado e débitos em
[`docs/avaliacao-agentes.md`](../../docs/avaliacao-agentes.md). Kafka fora.
Sem PR nesta passada: capturas desktop+mobile para aprovação do dono antes
de qualquer PR; quem promove para `main`/produção é o dono.

## Requisitos

### Analista (A1–A12)

- **A1** A rodada diária parte das preferências de aviso: quem escolheu
  tipos/horário entra mesmo sem canal ligado, e o resumo/vagas caem na
  central. Canal (e-mail/push) é só entrega.
- **A2** Tipo desligado não avança o cursor do canal.
- **A3** Falha parcial de canal não duplica central/resumo na nova
  tentativa: a central só grava quando todos os canais dão certo.
- **A4** Falha do e-mail de “currículo pronto” não derruba o aviso
  (try/catch no servidor).
- **A5** Baixar PDF/.tex com trechos sem prova (“conferir”) exige
  confirmação explícita listando os trechos.
- **A6** A tela diz a verdade sobre cidade/preferências: ajudam a preparar
  textos (cidade também a busca do Indeed no Claude) e não escondem vagas
  na busca do site. Filtro presencial é débito documentado.
- **A7** A dica do campo de cargos avisa o limite de 4 e que os primeiros
  valem.
- **A8** Funil honesto: teto de 60 novas por portal conta o que ficou para
  a próxima busca (`capped`); duplicada entre fontes conta como já estava.
- **A9** A lista do administrador chama-se “E-mails liberados” (tela, guia
  e spec 022); administrador continua só o dono, lista suspensa.
- **A10** Tutorial grava só `tutorialVisto` (update parcial); conta antiga
  sem documento de perfil registrada na spec 023.
- **A11** “Possível match” vira “Nova vaga que combina com você” (+ EN).
- **A12** `invalid_prompt` e `invalid_changes` têm texto próprio em PT/EN.

### PO (1–7)

1. Pós-login: primeiro acesso → `#curriculo`, retorno → `#vagas`; tutorial
   com ação final “Incluir meu currículo”, pular → Vagas, passos com link
   para a tela.
2. Primeiros passos só fecha com currículo e cargos; cargos, tecnologias,
   cidade e preferências antes do texto do currículo.
3. Guia alinhado à tela real (Buscar novas, nota × em comum,
   cargos/tecnologias nos primeiros passos).
4. Candidatura em sequência numerada: baixar PDF pronto → copiar → abrir o
   site da vaga → “Já enviei” secundário, com confirmação se houver “só
   você pode responder” sem resposta. Nunca enviar automaticamente.
5. Legenda do cartão explicando nota × tecnologias em comum.
6. Jargão recolhido: nota do career-ops recolhida, dica começa “Cole seu
   currículo como texto puro”, placeholder de um item, “Baixar PDF pronto”
   primário e `.tex` discreto.
7. Busca com zero novas: frase humana e funil recolhido em “Detalhes da
   busca”.

### UI/UX

Toast com × sempre e sem cobrir ação primária/cookie no mobile; topo mobile
com rótulo visível; `--lima-texto` AA; balões anunciados sem Backspace
destrutivo; tutorial com foco no título, progresso acessível/visível e foco
devolvido ao título; tema com nome visível e aria de ação; Avisos/Vagas
com carregando/vazio, limpar escondido quando vazio, foco após apagar,
anúncio de 0 vagas; erro do perfil com estilo de erro; navbar na coluna de
76rem; menu inferior legível em EN/320px; tooltip com max-width e quebra;
cartão sem faixa vazia e unidade rotulada; etapa confirma só após troca;
guia respeita menos movimento; pedir acesso com foco/ajuda/
`aria-describedby`; nota 4,5/4.5 por idioma; `overflow-wrap` em
e-mail/empresa/fonte.

### Documentação

`docs/avaliacao-agentes.md`, esta spec, índice `specs/README.md` com marca
de substituída nas vencidas (001, 004, 005), `docs/system-design.md` e
`README.md` sem divergências citadas, constituição com escopo conservador
registrado. Estado do ambiente `development` na Vercel não é afirmado sem
verificação: fica pendente explícito.

## Critérios de aceite

- Testes novos/atualizados para cada correção comportamental; suíte da
  raiz, lint/formato/build/testes de tela do front verdes; testes backend
  escritos para rodar no CI (sem Java local nesta passada).
- Capturas desktop+mobile de tutorial, currículo com balões, vagas/cartão,
  detalhe/candidatura, avisos, ajustes/admin com lista suspensa, usuário
  comum sem administração, guia e login/pedir acesso — conferidas
  visualmente, sem quebra, sem toast cobrindo, mobile inteiro.
- Nenhum PR aberto, nenhum merge, nada em `main`/produção.
- Débitos restantes priorizados com dono e próximo passo em
  `docs/avaliacao-agentes.md`.
