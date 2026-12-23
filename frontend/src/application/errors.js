// Texto de cada falha. O código vem do servidor, da IA, do kit ou do Claude.
const RETRY = 'Tente de novo em alguns minutos.';

const MESSAGES = {
  // servidor
  offline:
    'Sem conexão com o servidor. Suas mudanças ficam neste aparelho e vão para a conta quando a internet voltar.',
  sign_in_required: 'Sua sessão acabou. Entre de novo; o que você mudou continua neste aparelho.',
  internal_error: 'O servidor falhou. ' + RETRY,
  server_unavailable: 'O serviço não respondeu agora. ' + RETRY,
  limit_exceeded: 'Limite de uso atingido. Espere alguns minutos e tente de novo.',
  access_forbidden: 'Você não pode gerenciar quem entra neste app.',
  invalid_email: 'Confira o e-mail: ele não parece válido.',
  email_already_allowed: 'Esse e-mail já está liberado.',
  email_protected: 'Esse e-mail não pode ser removido por aqui.',
  email_not_allowed: 'Esse e-mail não está na lista.',
  body_too_large: 'O conteúdo enviado é grande demais. Reduza e tente de novo.',
  account_full: 'A conta chegou ao limite de itens. Apague vagas antigas.',
  email_not_configured: 'O envio de e-mail não está disponível agora.',
  email_recipient_refused: 'O e-mail não pôde ser enviado para este endereço.',
  email_failed: 'O e-mail não saiu. ' + RETRY,
  push_blocked:
    'Sem a permissão do navegador, não dá para mandar notificações. Você pode mudar nas permissões do site.',
  push_unsupported: 'Este navegador recusou as notificações. Confira a internet ou tente em outro navegador.',
  not_found: 'Esse aviso não está mais aqui.',
  push_failed: 'A notificação não saiu. Desligue e ligue de novo neste aparelho.',
  // IA
  ai_not_configured: 'Falta configurar a IA em Ajustes.',
  ai_invalid_key: 'A chave da IA foi recusada. Confira em Ajustes.',
  ai_unknown_model: 'Esse modelo não existe nesse endereço. Confira em Ajustes.',
  ai_no_credit:
    'Sua conta nesse serviço está sem saldo. Adicione créditos no site dele; a assinatura do Claude não vale para a API.',
  ai_unreachable:
    'Não consegui falar com a IA. Pode ser a internet, ou o serviço não aceita chamadas vindas do navegador. Nesse caso, use a IA da sua conta ou o OpenRouter.',
  ai_unavailable: 'O serviço de IA respondeu com erro. ' + RETRY,
  empty_completion: 'A IA respondeu em branco. Tente de novo.',
  invalid_json: 'A resposta veio incompleta. Tente de novo.',
  refused: 'A IA não respondeu a este texto. Revise a descrição da vaga.',
  // Claude e kit
  not_granted: 'Você não autorizou o app a usar esse recurso. Recarregue a página para decidir de novo.',
  approval_required: 'Falta autorizar. Toque de novo e escolha Permitir.',
  rate_limited: 'Limite de uso atingido. Espere alguns minutos e tente de novo.',
  session_expired: 'Sua sessão expirou. Entre de novo no Claude.',
  needs_reauth: 'A conexão expirou. Reconecte nas configurações do Claude.',
  upstream_error: 'O serviço não respondeu agora. ' + RETRY,
  blocked_by_policy: 'Sua conta não permite essa conexão.',
  server_not_connected: 'O career-ops só responde no JobPulse instalado no computador. Abra-o pelo menu Iniciar.',
  no_access:
    'Falta a permissão de acesso ao computador. Toque em Permissões do app, ligue o acesso total e tente de novo.',
  kit_not_found: 'Não achei o kit em Projects\\radar-vagas, na sua pasta de usuário.',
  // app
  cancelled: 'Ação cancelada.',
  not_loaded: 'Espere as vagas carregarem e tente de novo.',
};

export function describeError(error, fallback = 'Não consegui salvar. Tente de novo.') {
  if (error?.code === 'ai_unavailable' && error.detail) return `O serviço de IA recusou o pedido: ${error.detail}`;
  if (MESSAGES[error?.code]) return MESSAGES[error.code];
  if (error?.code === 'kit_failed') return `Não consegui abrir o kit. ${error.message || ''}`;
  if (error?.code === 'tool_error' && error.message) return error.message;
  return fallback;
}
