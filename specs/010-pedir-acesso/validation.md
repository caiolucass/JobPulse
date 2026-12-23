# Validação

- Front: `npm run lint`, `npm run format:check` e `npm run build` verdes;
  suíte de tela 73/73 (pedir acesso na entrada, aprovar/recusar no painel,
  formulário em inglês, entrada sem login).
- Back: testes de integração novos cobrem resposta idêntica para e-mail novo,
  já liberado, já pendente e honeypot; pedido não libera sozinho; recusa com
  espera; aprovação liberando; não-dono sem ver nem decidir; conteúdo cifrado;
  rate limit por endereço. Rodam no CI do PR (sem Java/Docker local).
- Limites restantes: sem conta do dono ainda, não há aviso na central (o
  pedido espera no painel); tetos globais (50/dia, 100 pendentes) podem
  segurar pedido legítimo em dia de abuso, com a mesma resposta genérica;
  quem pede não é avisado da decisão (entra tentando de novo com o e-mail).
