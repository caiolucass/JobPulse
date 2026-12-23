# 0004 — Conectar um assistente sem complicação, em linguagem simples

- **Estado:** Proposto — em preparação, ainda sem PR (22/12/2026)
- **Relacionado:** seção "Conectar um assistente" do [README](../../README.md)

## Contexto

Hoje já existem três jeitos de usar uma IA com o JobPulse: copiar e colar o pedido em outro site, ligar a própria chave em Ajustes, ou usar o kit no computador junto do career-ops. O problema não é falta de caminho — é que os nomes e passos assustam quem não é da área técnica. Termos como chave de API, MCP e kit aparecem antes de a pessoa entender o benefício.

Ao mesmo tempo, o app precisa continuar completo sem IA: conectar um assistente é ajuda opcional, nunca requisito.

## Decisão proposta

- O caminho de conectar um assistente é guiado e em linguagem simples: cada passo diz o que fazer, por que, e o que acontece se a pessoa parar no meio. Termo técnico só aparece quando é inevitável, explicado em uma frase.
- A ordem de apresentação é do mais simples ao mais técnico: primeiro copiar e colar, sem configurar nada; depois a chave própria dentro do app; por último o kit no computador.
- Erro nesse caminho aparece em mensagem simples, sem detalhe interno do servidor e sem instrução que só o dono da instalação deveria ver.
- Conectar não muda as regras: o assistente prepara, a pessoa aprova, nada é enviado sozinho, e texto de vaga continua sendo dado, não ordem (ver [0003](0003-conteudo-externo-e-dado-nao-instrucao.md)).

## Alternativas consideradas

- **Exigir IA para usar o app:** deixaria de fora quem não quer ou não pode pagar, e o app já entrega o essencial por regras.
- **Esconder os caminhos técnicos:** quem usa o kit e o career-ops precisa deles. O problema é a ordem e a linguagem, não a existência.

## Consequências

- Quem não é técnico consegue ligar um assistente sem ajuda, e quem é técnico continua achando os caminhos avançados.
- Textos de tela e de ajuda passam a ser revisados com o mesmo cuidado que o código: jargão sem explicação é defeito.
- Enquanto estiver proposto, valem os caminhos atuais, descritos no README.
