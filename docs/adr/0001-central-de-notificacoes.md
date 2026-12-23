# 0001 — Central de notificações dentro do app

- **Estado:** Aceito — [PR #34](https://github.com/caiolucass/JobPulse/pull/34) aprovado e publicado na `main` (22/12/2026)
- **Relacionado:** pedidos anotados no backlog: sino de notificações no computador e no celular, som nos avisos e animação no botão "Sincronizar agora"

## Contexto

O JobPulse avisava de dois jeitos: notificação no aparelho (Web Push, ligada em Ajustes em cada aparelho) e resumo por e-mail. Os dois avisam na hora, mas não deixavam um lugar dentro do app para rever o que chegou: se a pessoa dispensasse a notificação, o aviso sumia da vista dela.

O pedido anotado era um sino com histórico: ver os avisos recebidos, quais já foram lidos e quais não, no computador e no celular.

## Decisão

Criar uma central de notificações dentro do app, com histórico e marcação de lido/não lido, alimentada pelos mesmos eventos que geram push e e-mail. A central é a fonte do histórico; push e e-mail continuam sendo só o aviso de que algo novo chegou. Junto entraram o som curto de aviso novo com o app aberto (com liga/desliga em Ajustes) e a animação do botão "Sincronizar agora", respeitando quem pediu menos movimento.

Sem infraestrutura nova de mensageria nesta decisão: o projeto tem poucos usuários e já usa PostgreSQL e Redis, que dão conta do histórico e da entrega. Se um dia o volume pedir outra coisa, isso vira uma decisão nova, com o motivo registrado.

Sobre o som: com o app aberto, o som é do próprio app; com o app fechado, quem manda no som da notificação é o sistema do aparelho, e o app não controla isso. A decisão não promete o que a plataforma não entrega.

## Alternativas consideradas

- **Só push e e-mail, sem histórico:** era o estado anterior. Simples, mas o aviso dispensado se perdia.
- **Serviço externo de notificações:** resolveria entrega e histórico, mas colocaria dados da busca de emprego em mais um terceiro, contra o princípio de manter o dado perto da pessoa.

## Consequências

- A pessoa ganha um lugar único para rever avisos, e o sino mostra quantos ainda não foram lidos.
- Nasce dado novo para guardar e apagar junto com a conta: aviso guardado é dado pessoal e segue as mesmas regras de privacidade do resto do app.
- Publicado no PR #34: a tela Avisos é a central, com histórico do mais novo para o mais velho, e o sino soma os avisos do app com as não lidas do servidor, no computador e no celular.
