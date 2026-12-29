# 039 — Tutorial obrigatório, guiado por ação

Substitui o tutorial de slides da spec 023. Ensinar é fazer: cada passo
executa uma ação real no app e só avança quando ela acontece.

## Regras

1. **Gate no primeiro acesso.** Conta logada que nunca concluiu o
   tutorial (`tutorialVisto` falso) só vê o tutorial — sem menu, sem
   vagas, sem atalho por rota. Sair da conta continua possível.
2. **Admin também faz.** O dono usa o mesmo app; papel não pula o
   tutorial. Quem já concluiu (ou pulou na versão antiga, que gravava
   `tutorialVisto`) **não** é travado de novo.
3. **Progresso salvo e retomada.** Cada passo concluído grava
   `tutorialPasso` no documento de perfil (update parcial). Fechar,
   recarregar ou trocar de aparelho retoma no passo seguinte.
4. **Passos por ação (4):**
   1. *Conte quem você é* — preencher cargo(s) e tecnologia(s) reais e
      salvar no perfil. Sem os dois, não avança.
   2. *Inclua seu currículo* — colar o texto ou enviar arquivo (mesma
      importação da tela Currículo) e salvar; ou declarar
      explicitamente "incluo depois" (decisão registrada no passo, sem
      inventar currículo).
   3. *Busque vagas de verdade* — executar a busca real
      (`discoverJobs`) com o perfil salvo; avança com o resultado que
      vier, inclusive zero vagas ou falha da fonte (a ação aconteceu).
   4. *Revise antes de enviar* — se houver vaga, favoritar/desfavoritar
      uma vaga real da lista; confirmar a regra "quem envia sou eu".
      Concluir grava `tutorialVisto` e libera o app em Vagas.
5. **Rever no Guia** reabre o mesmo fluxo em modo revisão: ações reais
   continuam valendo (salvar perfil, buscar), mas concluir/fechar volta
   ao Guia e não apaga o progresso de quem já tinha concluído.
6. **Acessibilidade/mobile:** tela própria (não diálogo sobre o app),
   foco no título de cada passo, progresso anunciado (`role=status`),
   alvos ≥44px, teclado completo, 320px sem rolagem horizontal,
   PT-BR/EN. Erros genéricos; nunca envia candidatura.

## Bibliotecas (decisão)

- **Motion** (já no bundle) segue para microinteração; tutorial usa só
  CSS/transição leve, sem nova dependência.
- **Radix/shadcn:** padrões bons (foco, aria), mas adotar agora traria
  runtime novo + Tailwind (shadcn) ou vários pacotes Radix para
  componentes que o app já tem acessíveis e testados (Dialog, tabs,
  radiogroup próprios). Custo de bundle/CSP/Trusted Types e retrabalho
  visual sem ganho comprovado nesta frente: **não adotar**. Reavaliar
  se surgir componente complexo novo (combobox, menu) — aí Radix
  pontual, medindo bundle antes/depois.
- Regra: biblioteca nova só com ganho medido (bundle, a11y, manutenção)
  registrado na spec da frente.

## Aceitação

- Conta nova cai no tutorial e nenhuma rota interna abre antes de
  concluir; admin idem; conta com `tutorialVisto` entra direto.
- Recarregar no meio retoma no passo salvo.
- Passo 1 sem cargo/tecnologia não avança; com, salva no perfil.
- Busca do passo 3 chama a busca real; concluir libera Vagas e grava
  `tutorialVisto`.
