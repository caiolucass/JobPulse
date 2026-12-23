# Validação
- Front: `npm run lint`, `npm run format:check`, `npm run build` e a suíte de
  tela (`test:ui`) com 63 testes passando, incluindo os novos de central com
  sino e marcar lidas, som liga/desliga e animação com menos movimento
  (requisitos 2, 3, 5, 6 e 7).
- Back: código principal e de teste compilando; testes unitários rodando
  (27 passando; os 7 de cliente HTTP falham neste ambiente porque a rede
  direta do Java é bloqueada aqui, sem relação com esta mudança). O teste de
  integração novo cobre os requisitos 1, 3 e 4 e roda no CI do PR, onde há
  banco e rede.
