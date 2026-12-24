# Avaliação dos agentes — JobPulse

Avaliação completa feita por três papéis — analista de requisitos, PO
(Product Owner) e UI/UX — sobre o app como ele está na branch local
`feat/agentes-avaliacao` (sobre as correções de fluxo já aprovadas pelo dono,
ainda sem PR). Este documento registra o projeto, o que cada agente achou, o
que foi corrigido nesta passada (spec `specs/024-avaliacao-agentes/`) e os
débitos que ficam, priorizados, com dono e próximo passo. Kafka segue fora,
por decisão do dono. Nada aqui foi publicado: capturas vão para aprovação
antes de qualquer PR, e quem promove para `main`/produção é o dono.

## O projeto, documentado

### O que é

App de busca de emprego em pt-BR (com EN): reúne vagas, mostra quanto cada
uma combina com o currículo da pessoa, gera um currículo em PDF por vaga,
prepara a candidatura e avisa por notificação e e-mail. **Quem envia é sempre
a pessoa** — nenhum caminho do código envia candidatura ou mensagem a
recrutador, e nenhum fato é inventado: o que não está no currículo base
aparece como lacuna.

### Arquitetura

- **Front** (`frontend/src/`, React 19, PWA): quatro camadas —
  `domain/` (funções puras: nota, lacunas, PDF/LaTeX, documentos),
  `application/` (estado e casos de uso), `infrastructure/` (API, IndexedDB,
  IA, kit) e `ui/` (só mostra). Dependências apontam para o domínio; ESLint
  confere. Funciona sem internet com cópia no aparelho (IndexedDB,
  write-behind) e sincroniza quando a conexão volta.
- **Back** (`backend/`, Java 21 + Spring Boot): um pacote por contexto
  (`identity`, `jobs`, `notification`, `assistant`, `shared`), cada um com
  `domain`, `application`, `infrastructure` e `web`; `ArchitectureTest`
  confere as dependências. Servidor sem estado: sessão, limites, travas e
  cache no Redis; PostgreSQL guarda contas e documentos cifrados.
- **Kit local + MCP** (`kit/`, `mcp/`): única porta para o career-ops no
  computador da pessoa. O career-ops é o motor e a fonte do método; sem
  chave, o app usa o método dele no aparelho e, no computador, os scripts
  reais pelo kit. Com chave (avançado), o agente conectado alimenta o mesmo
  caminho, com as mesmas travas.
- **Publicação**: na Vercel, front e back são dois serviços do mesmo projeto
  (`vercel.json`); em servidor próprio, `deploy/` põe Nginx na frente de
  várias cópias. O ambiente `development` na Vercel **não foi verificado
  nesta passada** — o estado dele continua pendente de conferência pelo dono
  (ver README, seção de development).

### Fluxos

1. **Entrar**: Google (ou LinkedIn, quando ligado), sem senha. Só e-mail
   liberado entra; quem não foi liberado pede acesso na tela de entrada e o
   administrador aprova ou recusa em Ajustes → Administração. Pós-login:
   primeiro acesso (sem currículo) cai em **Currículo**; retorno cai em
   **Vagas**. O tutorial de primeiro acesso aparece uma vez por conta, dá
   para pular (vai para Vagas) e a ação final é “Incluir meu currículo”.
2. **Currículo**: cargos (a busca usa até 4), tecnologias, cidade e
   preferências viram **balões** com Enter (cidade é um balão só, com a
   vírgula dela); o gravado continua texto separado por vírgula. Depois vem o
   currículo completo (colar texto puro ou enviar arquivo; salvar formata).
   A caixa “Valendo agora” mostra o que a busca e a análise estão usando.
   Cidade e preferências ajudam a preparar textos (e a cidade, a busca do
   Indeed no Claude); na busca do site elas **não** escondem vagas — a tela
   diz isso, em vez de prometer filtro que não existe.
3. **Buscar vagas**: botão **Buscar novas** (servidor: Gupy, Jobicy,
   Himalayas e ATS curados Greenhouse/Lever/Ashby; no Claude, Indeed pelo
   conector) ou adicionar por link/descrição/alerta do LinkedIn trazido pela
   pessoa. A resposta é uma frase humana; o funil (encontradas, já estavam,
   antigas, fora do perfil, ficaram para a próxima pelo limite da fonte)
   fica recolhido em **Detalhes da busca**. Duplicada entre fontes conta
   como “já estava”.
4. **Vaga**: cartão mostra nota de 5 (quando analisada) ou tecnologias em
   comum, com legenda explicando. Abrir a vaga mostra abas Análise,
   Currículo, Candidatura e Vaga, com etapa selecionável. A análise compara
   requisito a requisito; o currículo gerado só reorganiza fatos e lista
   trechos sem prova em “conferir” — baixar PDF/.tex com trecho sem prova
   exige confirmação explícita. **Baixar PDF pronto** é o caminho principal;
   o `.tex` é discreto, para quem quer compilar por conta própria.
5. **Candidatura**: sequência numerada — 1 baixar o PDF pronto, 2 copiar
   carta e respostas, 3 abrir o site da vaga e enviar você, 4 marcar
   “Já enviei” (secundário; com itens em “Só você pode responder” sem
   resposta, pede confirmação). Nunca envia automaticamente.
6. **Avisos**: central com histórico (vaga nova que combina, currículo
   pronto, resumo do dia, pedidos de acesso para o administrador), lidos e
   não lidos. A rodada diária parte das **preferências** de tipos/horário:
   quem escolheu entra mesmo sem canal ligado, e o resumo cai na central;
   e-mail e push são só entrega. Tipo desligado não avança o cursor do
   canal; falha parcial de canal não duplica a central na nova tentativa.
7. **Guia rápido** (`#guia`): público, sem login, nos dois idiomas, alinhado
   às telas reais (Buscar novas, nota × em comum, cargos/tecnologias nos
   primeiros passos) e com o tutorial revisto a partir dele.

### Fontes de vagas

Gupy, Jobicy, Himalayas e ATS curados (Greenhouse, Lever, Ashby) no
servidor; Indeed pelo conector dentro do Claude; LinkedIn só pelo que a
pessoa traz (alerta por e-mail, página copiada, link compartilhado) — sem
login automatizado e sem raspagem. Um portal fora do ar não derruba a busca
e a falha aparece para a pessoa.

### Papéis: administrador × usuário comum

O dono da instalação é o **administrador**; qualquer outra conta liberada é
**usuário comum**. Só o administrador vê Ajustes → Administração, os pedidos
de acesso e a lista suspensa **“E-mails liberados (N)”** (nome corrigido
nesta passada: a lista é de e-mails liberados, não de usuários cadastrados),
e só ele libera/remove e-mails — remover vale na hora. Usuário comum não vê
a lista nem no índice de Ajustes, e o servidor recusa os pedidos com erro
genérico, sem vazar detalhe interno. A reserva de produção
(`ALLOWED_EMAILS`) continua existindo para o dono nunca ficar trancado fora.

### Tutorial e balões

Tutorial: uma vez por conta (`tutorialVisto` gravado com update parcial —
só esse campo; conta antiga sem documento de perfil ganha documento só com
ele), passos com link para a tela de verdade, progresso visível e anunciado
(“Passo X de Y”), foco no título ao abrir e de volta ao título da tela ao
fechar, pular vai para Vagas e a ação final leva ao currículo. Balões:
Enter/vírgula confirmam, × remove, Backspace com campo vazio **não** apaga
balão, inclusão/remoção são anunciadas (`role=status`) e a dica da cidade é
uma só, dizendo a verdade sobre onde ela é usada.

## O que cada agente achou e o que foi corrigido

### Analista de requisitos (A1–A12)

- **A1** Rodada partia dos canais: quem não ligou e-mail/push nunca recebia
  resumo nem central. Corrigido: a rodada parte das preferências
  (`findUserIds`), canal é só entrega, sem canal o resumo/vagas caem na
  central. Teste backend novo.
- **A2** Resumo genérico com “vaga compatível” desligada avançava o cursor
  do canal e o período se perdia ao religar. Corrigido: tipo desligado não
  avança cursor. Teste backend novo.
- **A3** Falha parcial de canal duplicava central/resumo na nova tentativa.
  Corrigido: a central só grava quando todos os canais dão certo; a nova
  tentativa grava uma vez. Teste backend novo.
- **A4** E-mail de “currículo pronto” sem proteção derrubava o aviso.
  Corrigido: try/catch no servidor; central e push já valeram. Teste novo.
- **A5** Baixar PDF/.tex com trechos sem prova (“conferir”) não pedia
  confirmação. Corrigido: confirmação explícita listando os trechos.
- **A6** Tela prometia filtro por cidade/preferências que a busca do site
  não faz. Escolha segura: verdade na tela (dicas reescritas), sem inventar
  filtro novo nesta passada. Filtro presencial fora da cidade mantendo
  remotas vira débito documentado abaixo.
- **A7** Limite de 4 cargos era silencioso. Corrigido: dica do campo avisa
  que a busca usa até 4 e os primeiros valem.
- **A8** Funil desonesto no teto de 60 novas por portal e duplicada entre
  fontes sumia da conta. Corrigido: campo `capped` no funil (“ficaram para
  a próxima busca, pelo limite de cada fonte”) e duplicada conta como já
  estava. Testes backend novos.
- **A9** “Usuários cadastrados” era nome errado da lista. Corrigido para
  “E-mails liberados” na tela, no guia e na spec 022 (admin continua só o
  dono, lista suspensa).
- **A10** Tutorial gravava o perfil inteiro. Corrigido: update parcial só
  de `tutorialVisto`; conta antiga registrada na spec 023.
- **A11** “Possível match” era jargão em inglês. Corrigido para “Nova vaga
  que combina com você” (+ EN), inclusive no aviso do sistema.
- **A12** Códigos `invalid_prompt`/`invalid_changes` caíam no texto
  genérico. Corrigido: textos próprios em PT e EN.

### PO (1–7)

1. Pós-login e tutorial: primeiro acesso → Currículo, retorno → Vagas;
   tutorial com ação final “Incluir meu currículo”, pular → Vagas, passos
   com link para a tela.
2. Onboarding (Primeiros passos) só fecha com currículo **e** cargos (passo
   novo de cargos); cargos/tecnologias/cidade/preferências vêm antes do
   texto do currículo na tela.
3. Guia alinhado à tela real: “Buscar novas”, nota × em comum,
   cargos/tecnologias nos primeiros passos, sem “Sincronizar agora”.
4. Aba Candidatura com sequência numerada baixar PDF → copiar → abrir site
   → “Já enviei” secundário, com confirmação se houver “só você” sem
   resposta; nunca envia automaticamente.
5. Legenda do cartão (nota × tecnologias em comum, abrir para analisar) e
   texto honesto sobre o número.
6. Jargão recolhido: nota do career-ops em “Como isso é feito, sem chave”,
   dica do currículo começa “Cole seu currículo como texto puro”,
   placeholders de um item só, “Baixar PDF pronto” primário e `.tex`
   discreto.
7. Busca com zero vagas novas: frase humana; funil recolhido em “Detalhes
   da busca”.

### UI/UX (alta e média, onde coube com segurança)

Toast com × sempre, sem cobrir ação primária/cookie no mobile; ícones do
topo mobile com rótulo visível (trocar conta/sair/tema); `--lima-texto` com
contraste AA para texto verde; balões com anúncio `role=status`, sem
Backspace destrutivo, dica da cidade uma só, caixa sem linha vazia alta;
tutorial com foco no título, progresso acessível e visível, foco devolvido
ao título da tela; tema com nome visível, rótulo válido e aria como ação
(“Cores: X. Toque para trocar.”); Avisos/Vagas com estados
carregando/vazio, limpar escondido quando vazio, foco após apagar e
anúncio de 0 vagas; erro do perfil com estilo de erro; navbar alinhada à
coluna de 76rem; menu inferior legível em EN/320px; tooltip com max-width
e quebra; cartão sem faixa vazia permanente e unidade rotulada; etapa
confirma só após a troca; guia respeita menos movimento; pedir acesso com
foco, ajuda e `aria-describedby`; nota 4,5/4.5 conforme o idioma;
`overflow-wrap` em e-mail/empresa/fonte.

## Débitos restantes, priorizados

| # | Débito | Dono | Próximo passo |
|---|---|---|---|
| 1 | Decisão de ICP: dev × pessoa comum (textos, fontes e onboarding ainda misturam os dois públicos) | Dono (Caio) | Decidir público principal; depois ajustar guia/onboarding/fontes numa spec própria |
| 2 | Pós-envio: recusada, oferta e follow-up não têm fluxo (etapas existem, sem lembrete nem próximo passo guiado) | PO + dono | Spec de acompanhamento pós-envio, sem enviar nada automaticamente |
| 3 | Métricas de funil do produto com privacidade (hoje não há medição de ativação/conversão) | Dono | Decidir se mede, o quê, com consentimento e sem dado pessoal; registrar em ADR |
| 4 | Aviso de aprovação de acesso: quem pediu não é avisado quando é aprovado/recusado | Analista | Avisar por e-mail só com texto genérico e sem vazar regra de liberação; spec curta |
| 5 | Privacidade/suporte: canal de suporte e texto de privacidade para pessoa comum ainda fracos | PO | Página de privacidade/suporte em linguagem simples, ligada ao guia |
| 6 | Filtro presencial fora da cidade mantendo remotas (A6 ficou só na verdade na tela) | Analista | Spec com regra de local/remoto por fonte e testes de funil |
| 7 | `app.css` em camadas, 4.316 linhas após esta passada: achar regra custa e camadas se sobrescrevem | UI/UX | Separar por área sem mudar valores, em PR próprio com capturas lado a lado |
| 8 | Dedup por URL canônica (mesma vaga com parâmetros diferentes entra duas vezes) | Analista | Canonicalizar URL na entrada e no funil, com teste de duplicada |
| 9 | Paridade PT/EN: textos novos ganham EN na mesma passada, mas não há trava automática completa | UI/UX | Teste que lista chave PT sem EN e falha no CI |
| 10 | Specs duplicadas (005 ×2, 006 ×2, 010 ×3) e specs sem `validation.md` | Analista | Renumerar só com índice atualizado; completar validation das vigentes |
| 11 | Conta lembrada: abertura depende de marca no aparelho; sessão expirada pode confundir | Analista | Revisar estados de entrada e textos de sessão expirada com teste |
| 12 | Vaga apagada pode ressuscitar na próxima busca (id volta a ser “novo”) | Analista | Guardar lápide de apagadas por período e contar no funil |
| 13 | Truncamentos silenciosos (limites de texto/lista sem aviso à pessoa) | Analista | Inventariar limites e avisar onde a pessoa perde conteúdo |
| 14 | Ambiente `development` na Vercel sem verificação nesta passada | Dono | Conferir banco/cache/OAuth e atualizar o README com o estado real |

## Limites honestos desta passada

- Sem Java local: testes backend foram escritos e rodam no CI; aqui só
  front (lint, formato, build, testes de tela) e suíte da raiz foram
  executados.
- Nenhum PR aberto, nenhum merge, nada em `main`/produção: entrega é
  capturas desktop+mobile para aprovação do dono.
- Correções que exigiriam decisão de produto (ICP, pós-envio, métricas)
  ficaram como débito documentado, não como comportamento inventado.
