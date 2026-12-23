# 0001 — Central de notificações dentro do app

- **Estado:** Proposto — [PR #34](https://github.com/caiolucass/JobPulse/pull/34) aberto, ainda não publicado (22/12/2026)
- **Relacionado:** pedidos anotados no backlog: sino de notificações no computador e no celular, som nos avisos e animação no botão "Sincronizar agora"

## Contexto

Hoje o JobPulse avisa de dois jeitos, já publicados: notificação no aparelho (Web Push, ligada em Ajustes em cada aparelho) e resumo por e-mail. Os dois avisam na hora, mas não deixam um lugar dentro do app para rever o que chegou: se a pessoa dispensar a notificação, o aviso some da vista dela.

O pedido anotado é um sino com histórico: ver os avisos recebidos, quais já foram lidos e quais não, no computador e no celular.

## Decisão proposta

Criar uma central de notificações dentro do app, com histórico e marcação de lido/não lido, alimentada pelos mesmos eventos que hoje geram push e e-mail. A central é a fonte do histórico; push e e-mail continuam sendo só o aviso de que algo novo chegou.

Sem infraestrutura nova de mensageria nesta decisão: o projeto tem poucos usuários e já usa PostgreSQL e Redis, que dão conta do histórico e da entrega. Se um dia o volume pedir outra coisa, isso vira uma decisão nova, com o motivo registrado.

Sobre o som: com o app aberto, o som pode ser do próprio app; com o app fechado, quem manda no som da notificação é o sistema do aparelho, e o app não controla isso. A proposta não promete o que a plataforma não entrega.

## Alternativas consideradas

- **Só push e e-mail, sem histórico:** é o estado atual. Simples, mas o aviso dispensado se perde.
- **Serviço externo de notificações:** resolveria entrega e histórico, mas colocaria dados da busca de emprego em mais um terceiro, contra o princípio de manter o dado perto da pessoa.

## Consequências

- A pessoa ganha um lugar único para rever avisos, e o sino mostra quantos ainda não foram lidos.
- Nasce dado novo para guardar e apagar junto com a conta: aviso guardado é dado pessoal e segue as mesmas regras de privacidade do resto do app.
- Enquanto esta decisão estiver proposta, o comportamento publicado continua sendo só push e e-mail.
