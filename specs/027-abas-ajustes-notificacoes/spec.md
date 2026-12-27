# 027 — Abas separadas: Ajustes e Notificações

Pedido de Caio em 27/12/2026: uma aba separada para Ajustes e outra para
Notificações. Antes, as preferências de aviso moravam dentro de Ajustes
(seção "Avisos") e o histórico era a aba "Avisos".

- A aba **Notificações** (`#notificacoes`) junta o histórico (sino, não
  lidos, marcar como lido, limpar) e, embaixo dele, as preferências:
  o que receber, horário do resumo, como chega (aparelho, e-mail, som,
  vibração), teste e diagnóstico.
- A aba **Ajustes** (`#ajustes`) fica com conta, Administração (só admin),
  assistente, career-ops, instalar, acessibilidade, dados e cookies —
  sem seção de avisos.
- O endereço antigo `#avisos` continua valendo e cai em `#notificacoes`
  (links e notificações já entregues não quebram).
- Nada muda no servidor nem nas preferências guardadas: é só onde cada
  coisa mora na tela. Mensagens de erro seguem genéricas.
- Frentes locais ainda não publicadas que mexem no painel de avisos
  (WhatsApp) ou na abertura da sessão (conta lembrada) não entram aqui;
  ao publicar, o painel de avisos passa a viver na aba Notificações.

- A numeração pula a 026 de propósito: ela está reservada para a frente do
  WhatsApp (ainda não publicada).
- Débito aceito: rotas de aviso nascidas no servidor ainda dizem `avisos`;
  o alias `#avisos` é o que as mantém caindo na aba certa.
- No topo da aba há atalho "Ligar ou mudar os avisos" para as preferências,
  para quem já tem histórico longo não precisar rolar a lista inteira.
