# 001: Radar de vagas

> **Substituído** pelas specs 002, 003, 007 e 021. Histórico mantido; ver `specs/README.md`.

**Problema.** Achar vaga, julgar se combina e adaptar o currículo toma horas, e boas vagas passam despercebidas.
**Usuário.** Quem usa o career-ops na própria máquina.

## Requisitos

**R1. Fontes de vagas.** Reunir vagas do Indeed (pelo conector, no app), da Gupy, dos portais do career-ops e de alertas do LinkedIn.
- Dado um termo, quando busco na Gupy, então recebo cargo, empresa, local, data e link https.
- Dado um alerta colado do LinkedIn, quando importo, então cada vaga entra uma vez no pipeline.
- Dada uma vaga já presente, quando a adiciono de novo, então nada é duplicado.

**R2. Análise.** Dar nota de 0 a 5 com evidência.
- Dada uma vaga, quando analiso, então cada requisito obrigatório tem veredito e trecho do currículo, ou "falta".

**R3. Currículo por vaga.** Gerar currículo adaptado sem inventar.
- Dado um currículo gerado, quando salvo, então os fatos são comparados ao `cv.md` e o resultado é mostrado.
- Dado um número que não existe no `cv.md`, então o currículo é reprovado.

**R4. Notificações.**
- Dada uma vaga nova com nota igual ou acima do limite, quando a rodada termina, então recebo um aviso, uma única vez.
- Dado um currículo novo, então recebo um aviso, uma única vez.
- Dado que o canal falhou, então a próxima rodada tenta de novo.

**R5. Candidatura.** Preparar respostas, carta e formulário.
- Dado o formulário pronto, então o processo para antes do envio e pede que a pessoa revise e clique.

**R6. App.** Ver vagas, análises, currículos e avisos em um lugar só.
- Dado o servidor MCP local ligado, quando sincronizo, então o app mostra as vagas do pipeline.
- Dado o servidor desligado, então o app continua útil com colar e importar arquivo.

## Fora de escopo

Envio automático de candidatura. Login ou raspagem do LinkedIn. Uso por várias pessoas.

## Riscos

A API pública da Gupy pode mudar sem aviso. O tópico do ntfy é legível por quem souber o nome.
