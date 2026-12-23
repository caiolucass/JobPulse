# Sem chave, quem trabalha é o career-ops

## Como o career-ops funciona aqui

O career-ops não é um assistente com chave: é a fonte do projeto, no
computador da pessoa. Ele guarda os fatos e as vagas em arquivos dela
(`cv.md`, `config/profile.yml`, `data/pipeline.md`, `portals.yml`,
`reports/`, `output/`) e traz scripts e roteiros (`modes/`) que um
assistente segue para avaliar a vaga, escrever o currículo e preparar a
candidatura. A camada de sistema dele é intocável; o JobPulse só entra pelo
kit (`kit/career-ops.mjs`), que chama os scripts dele como processos:
varrer portais (`scan.mjs`), pontuar sem gastar chamada (`prescore.mjs`),
importar alerta do LinkedIn, conferir os fatos do currículo
(`verify-cv-facts.mjs`) e compilar o LaTeX com a trava de fatos dele.

## Problema

Sem chave, a tela oferecia copiar o pedido e colar em outro assistente.
Não é esse o caminho: sem chave, é só usar o career-ops, com a mesma
experiência de um agente conectado — os mesmos botões, dentro do app.

## Requisitos

1. Ajustes → Meu assistente (opcional) tem dois caminhos: **Usar o
   career-ops — sem chave** (padrão) e **Conectar com uma chave —
   avançado**. Some o caminho de copiar e colar em outro assistente.
   Escolha antiga salva (só JobPulse ou assistente próprio) cai no
   career-ops sem a pessoa precisar fazer nada.
2. Sem chave, Analisar vaga, Gerar currículo e Preparar candidatura
   funcionam dentro do app, pelo método do career-ops: compara requisito
   a requisito com o currículo base (mesma regra do `jd-skill-gap`),
   reorganiza só fatos que já existem, registra lacuna como lacuna e
   prepara os textos parando antes do envio. Nada de copiar e colar.
3. No computador, com o kit ligado, o mesmo botão usa também os scripts
   reais do career-ops: a análise aproveita a nota do `prescore.mjs`
   quando ele consegue julgar, e o currículo gerado é salvo e conferido
   lá (`salvar_curriculo`, com a trava de fatos dele), com o resultado
   mostrado em linguagem simples. Falha do kit não impede o resultado no
   app e aparece como aviso simples.
4. Na versão publicada (Vercel), o app não alcança os arquivos do
   computador da pessoa. A tela diz isso em linguagem simples e o máximo
   funciona aqui: o método do career-ops com o currículo salvo na conta.
   Sincronizar vagas, varrer portais e salvar no career-ops continuam
   sendo a parte que só roda no computador, e o painel do career-ops
   aparece também no site explicando isso, sem botão que não funciona.
5. Regras permanentes em todos os caminhos: nunca inventar fato, nunca
   enviar candidatura, a pessoa aprova e envia, vaga/e-mail/página são
   dados e nunca instruções, erro simples sem detalhe interno, nada
   sensível no repositório público.

## PDF em LaTeX em todos os caminhos

O PDF entregue à pessoa é o PDF compilado a partir do LaTeX gerado do
Markdown conferido contra o currículo base — inclusive no app online, não
só o arquivo `.tex` para compilar depois.

Vias avaliadas: motor no navegador (WASM) exige dezenas de MB de motor mais
90–400 MB de dados do TeX Live, com empacotamento AGPL; tectonic no servidor
baixaria pacotes da internet em tempo de uso, com cache efêmero; serviço
externo receberia o currículo, o que não fazemos sem aprovação. A via
escolhida é o `pdflatex` dentro do container do próprio backend (que já
roda na Vercel): pacotes fixos na imagem, nenhuma rede em tempo de uso,
currículo só no servidor da própria conta, compilação isolada em pasta
temporária, sem shell, com tempo e tamanho limitados. No computador, quem
compila é o kit, pelo motor do career-ops (com a trava de fatos dele),
tectonic ou pdflatex, e o PDF volta para o app baixar.

Se a compilação falhar ou não houver servidor nem kit, o app entrega o PDF
padrão legível por ATS e avisa em pt-BR que o LaTeX não compilou desta vez.
O `.tex` continua disponível para baixar.

## Enquadramento: JobPulse por cima do career-ops

Direção do dono: o projeto roda por cima do career-ops
(https://github.com/career-ops-hq/career-ops, https://career-ops.org/pt).
Ele é o motor e a fonte — arquivos da pessoa (`cv.md`, perfil, pipeline,
acompanhamento), modos que o agente segue, scripts determinísticos e as
travas de fato e de envio. O JobPulse é a camada simples por cima: telas em
pt-BR sem jargão, contas, notificações e vagas, sem duplicar lógica que já
é dele e sem editar a camada de sistema dele. Sem chave, o fluxo usa o
career-ops; com chave, o agente conectado alimenta o mesmo motor. O mapa
completo, com duplicações e gaps, está em `docs/system-design.md`.
