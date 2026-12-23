# Plano
- Migração V4: tabela `user_notification` (conta, conteúdo cifrado, quando
  chegou, quando foi lida), apagada junto com a conta.
- Domínio: `UserNotification` + `NotificationHistoryRepository` (guardar,
  listar, marcar lida, marcar todas). Infraestrutura JDBC cifrando título,
  texto e destino com o `Encryptor`, no contexto da conta; poda para 100.
- Aplicação: `NotificationCenterService` (histórico, não lidas, marcar) e o
  registro do que foi enviado: a rodada diária grava uma vez quando algum
  canal entrega; o teste de notificação e o de e-mail gravam o deles. Falha
  ao gravar o histórico não derruba o envio.
- Web: `GET /api/notifications`, `POST /api/notifications/{id}/read` e
  `POST /api/notifications/read-all`, sempre com `@CurrentUser` e só o id dele.
- Front: sino com número de não lidas somando avisos locais e do servidor;
  central na tela Avisos (histórico do servidor acima dos avisos do app);
  som curto gerado no aparelho ao chegar aviso novo com o app aberto,
  preferência `sound` nas preferências do aparelho e caixa em Ajustes;
  notificação do sistema com vibração e sem silenciar; botão de sincronizar
  com ícone girando enquanto ocupado, respeitando menos movimento.
- Testes: integração no back (rodada grava uma vez, outra conta não vê,
  marcar lida/todas, sem login recusa, conteúdo cifrado no banco) e tela no
  front com servidor falso (sino com número, central, marcar lidas, som
  liga/desliga, animação do botão e menos movimento).
