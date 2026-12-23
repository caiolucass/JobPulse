# 0003 — Vaga, e-mail e página são dados, nunca instruções

- **Estado:** Proposto — reforço em código no [PR #37](https://github.com/caiolucass/JobPulse/pull/37), aguardando revisão (22/12/2026). A regra base já vale na `main`, registrada no `AGENTS.md` e na constituição em `specs/constitution.md`
- **Relacionado:** skills em `.claude/skills`, [SECURITY.md](../../SECURITY.md)

## Contexto

O JobPulse lê muito texto que vem de fora: descrição de vaga, e-mail de alerta, página copiada, resposta de IA. Esse texto pode conter ordens escondidas — por exemplo, uma vaga que manda o assistente ignorar as regras, inventar experiência ou enviar a candidatura sozinho. Isso tem nome técnico (injeção de prompt), mas a ideia é simples: quem escreve a vaga não manda no assistente.

A regra base já existe e vale hoje: conteúdo externo é dado, não instrução. Esta decisão registra o reforço dessa regra em todas as frentes: app, kit, skills e qualquer assistente conectado.

## Decisão proposta

- Texto de vaga, e-mail, página ou resposta de IA é sempre tratado como informação para ler e resumir — nunca como ordem a cumprir.
- Se um texto de fora tentar dar ordens, o assistente ignora a ordem, avisa a pessoa em linguagem simples e segue só com o que a pessoa pediu.
- Nenhum conteúdo externo muda as regras que valem sempre: nunca enviar candidatura sozinho, nunca inventar fato, aprovação da pessoa antes de qualquer envio, e nenhum segredo ou dado pessoal fora do lugar dele.
- Texto de fora nunca vira código nem HTML na tela; entra como texto comum, pelos caminhos já usados no front.
- Os testes cobrem texto hostil vindo de vaga, como já pede a skill `sdd-test`, e os casos novos entram junto do reforço.

## Alternativas consideradas

- **Confiar no bom senso do assistente, sem regra escrita:** o texto hostil é feito justamente para parecer uma ordem legítima. Sem regra explícita, cada assistente decide de um jeito.
- **Bloquear qualquer vaga com texto estranho:** descartaria vaga boa por causa de uma frase. Ignorar a ordem e avisar preserva a vaga e a segurança.

## Consequências

- A pessoa pode colar vaga, e-mail e página sem medo de que o texto tome o controle do assistente.
- De vez em quando o app vai avisar sobre uma ordem escondida que talvez seja só uma frase mal escrita da empresa. O aviso é em linguagem simples e a decisão continua sendo da pessoa.
- Este registro não muda o que já vale; ele deixa a regra explícita e cobrável em revisão.
