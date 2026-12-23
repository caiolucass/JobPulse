# Plano

- Migração `V6__access_requests.sql`: `access_request` com conteúdo cifrado,
  resumo com chave do e-mail, estado e datas; índice único parcial de pendente.
- Domínio `identity`: `AccessRequest` + `AccessRequestRepository`.
- `AccessRequestService`: validação, resposta única anti-enumeração, tetos,
  aprovação/recusa só do dono e aviso na central de notificações.
- Rotas: `POST /api/access-requests` pública (com CSRF e limite de rota
  aberta) e `GET/POST /api/account/access-requests[/{id}/approve|reject]`
  só do dono.
- Front: formulário na tela de entrada e pedidos pendentes no painel do dono,
  textos pt-BR/EN pelo dicionário existente.
