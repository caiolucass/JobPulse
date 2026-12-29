# 046 — Tutorial obrigatório interativo no primeiro login

A spec 039 criou o tutorial guiado por ação, mas o gate usava
`tutorialVisto`, o mesmo campo do tutorial de slides da spec 023.
Quem já tinha visto/pulado os slides (inclusive contas antigas)
nunca caía no tutorial interativo — na prática, ele "faltava" para
essas contas.

## Regra

- O gate passa a ser `tutorialPasso < 4`: conta nova (sem documento
  de perfil, passo 0), conta no meio do tutorial (passo 1–3) e conta
  antiga que só viu os slides (`tutorialVisto` sem passo) só veem o
  tutorial, em qualquer rota, admin inclusive.
- Quem concluiu o tutorial interativo tem `tutorialPasso: 4`
  (gravado ao concluir) e entra direto, sem travar de novo.
- Progresso e conclusão gravam só os campos do tutorial, como na
  spec 039; as guardas de gravação usam o passo, não `tutorialVisto`.
- Passos, textos e acessibilidade seguem os da spec 039.

## Aceitação

- Conta nova sem documento de perfil cai no tutorial.
- Conta com `tutorialVisto` dos slides e sem passo cai no tutorial
  uma vez; ao concluir, `tutorialPasso: 4` libera nos próximos acessos.
- Conta com `tutorialPasso: 4` entra direto em Vagas.

## Adendo — artigo walkthrough (Medium, useDemoPointer)

Avaliado o artigo indicado pelo Caio: ele monta um walkthrough passivo
(estado de passo + botão "Next") com o hook `useDemoPointer`, pacote
beta de 2023 que só troca o cursor do elemento. Não adotado: regrediria
o tutorial por ação (avançar sem fazer), sem gate/persistência/
acessibilidade, e somaria dependência beta sem manutenção recente aparente.

Aproveitada só a ideia de apontar a área do passo: cada passo destaca
a área da ação real com anel pulsante nativo (`.tutorial-destaque`),
respeitando `prefers-reduced-motion` e `forced-colors`. O avanço
continua exigindo a ação de verdade.

## Adendo 2 — artigo TechWishes (first-time visitors)

Artigo de conversão/marketing, não de técnica de tutorial. Aproveitado
o que cabe: um objetivo por tela (já era um passo/ação por vez),
próximo passo óbvio (destaque da área da ação + botão primário),
confiança sem inventar prova social (copy "nada é inventado" e "quem
envia sou eu") e mobile (alvos de 44px exigidos no AGENTS.md). Acrescentada
no passo 1 a orientação de jornada: 4 passos curtos, progresso salvo,
retoma do passo onde parou. Não adotado: live chat, popup de saída, fotos/
depoimentos e analytics/heatmaps — fora do produto e sem dado real.

## Adendo 3 — refinamento UI/UX (pedido do Caio, 29/12)

Sem lib nova. Barra de progresso acessível (`progressbar`) + stepper com
rótulos curtos que cabem em 320 px; copy de cada passo em 1–2 linhas;
requisito que falta explícito junto à ação (`aria-describedby` no botão
desabilitado) e checklist no passo 4; favorito vale pelo estado real da
vaga (já favoritada conta, desfavoritar volta a faltar); estado
"Salvando…" sem clique duplo; sucesso/erro/vazio com caixa própria;
barra de ações fixa no rodapé do cartão (alvo ≥ 44 px) e toast acima
dela, sem cobrir o CTA; `prefers-reduced-motion` e `forced-colors`
respeitados; temas claro/escuro só por variáveis existentes.
