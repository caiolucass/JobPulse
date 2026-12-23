# 0004 — Conectar um assistente sem complicação, em linguagem simples

- **Estado:** Proposto — em revisão no PR desta mudança (23/12/2026)
- **Relacionado:** seção "Conectar um assistente" do [README](../../README.md)

## Contexto

O career-ops é a fonte do projeto: guarda os fatos (`cv.md`, perfil, pipeline) e o método (modos e scripts) de avaliar a vaga, escrever o currículo e preparar a candidatura, no computador da pessoa. Sem chave, o caminho não é copiar e colar o pedido em outro assistente — é usar o career-ops, com a mesma experiência de um agente conectado: os mesmos botões, dentro do app.

Ao mesmo tempo, o app precisa continuar completo sem chave: conectar um assistente é ajuda opcional, nunca requisito. E a versão publicada não alcança os arquivos do computador da pessoa, então o limite precisa estar dito na tela, sem jargão.

## Decisão proposta

- Dois caminhos em Ajustes, pelo efeito: **Usar o career-ops — sem chave** (padrão) e **Conectar com uma chave — avançado**. Some o copiar e colar para outro assistente; escolha antiga salva cai no career-ops.
- Sem chave, analisar, gerar o currículo e preparar a candidatura rodam dentro do app pelo método do career-ops. No computador, com o kit ligado, os mesmos botões usam também os scripts reais dele (nota do prescore, currículo salvo e conferido lá). No site, a tela diz em linguagem simples que os arquivos do computador não são alcançados e o que só roda lá.
- Erro nesse caminho aparece em mensagem simples, sem detalhe interno do servidor e sem instrução que só o dono da instalação deveria ver.
- Conectar não muda as regras: o assistente prepara, a pessoa aprova, nada é enviado sozinho, e texto de vaga continua sendo dado, não ordem (ver [0003](0003-conteudo-externo-e-dado-nao-instrucao.md)).

## Alternativas consideradas

- **Exigir IA para usar o app:** deixaria de fora quem não quer ou não pode pagar, e o app já entrega o essencial por regras.
- **Copiar e colar em outro assistente sem chave:** rejeitado pelo dono do projeto em 23/12/2026 — sem chave, é só usar o career-ops, que é a fonte.
- **Esconder os caminhos técnicos:** quem usa o kit e o career-ops precisa deles. O problema é a ordem e a linguagem, não a existência.

## Consequências

- Quem não tem chave tem a mesma experiência de quem conectou um agente: os mesmos botões, sem sair do app. Quem é técnico continua achando o caminho com chave e o kit.
- Textos de tela e de ajuda passam a ser revisados com o mesmo cuidado que o código: jargão sem explicação é defeito.
- Enquanto estiver proposto, valem os caminhos atuais, descritos no README.
