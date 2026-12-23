// Texto de cada falha. O código vem do servidor, da IA, do kit ou do Claude.
import { t } from './i18n.js';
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
  invalid_access_request: 'Confira nome, e-mail e motivo: algo não parece válido.',
  access_request_not_found: 'Esse pedido não está mais esperando.',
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
  // assistente: toda falha diz onde arrumar e lembra a saída grátis
  ai_not_configured:
    'Falta terminar de conectar o assistente em Ajustes → Meu assistente. Enquanto isso, o career-ops faz tudo de graça, sem chave.',
  ai_invalid_key:
    'A chave foi recusada. Confira em Ajustes → Meu assistente se copiou a chave inteira, sem espaços. Enquanto isso, o career-ops faz tudo de graça, sem chave.',
  ai_unknown_model:
    'Essa versão não existe nesse serviço. Em Ajustes → Meu assistente, toque em “Ver opções” e escolha uma da lista. Enquanto isso, o career-ops faz tudo de graça, sem chave.',
  ai_no_credit:
    'Sua conta nesse serviço está sem saldo. Para continuar com ele, adicione saldo no site do serviço — a assinatura do Claude não cobre esse caminho. Enquanto isso, o career-ops faz tudo de graça, sem chave.',
  ai_unreachable:
    'Não consegui falar com o assistente. Pode ser a internet, ou esse serviço não aceita ser chamado direto do navegador. Confira a conexão e tente de novo; se continuar, escolha outro caminho em Ajustes → Meu assistente. Enquanto isso, o career-ops faz tudo de graça, sem chave.',
  ai_unavailable:
    'O assistente respondeu com erro. ' +
    RETRY +
    ' Se continuar, escolha outro caminho em Ajustes → Meu assistente. Enquanto isso, o career-ops faz tudo de graça, sem chave.',
  ai_browser_not_ready:
    'O assistente do navegador ainda não está pronto neste aparelho (ele existe no Chrome de computador atualizado, com espaço e memória de sobra). Em Ajustes → Meu assistente, toque em “Testar a conexão” para preparar, ou deixe o career-ops fazer, sem chave.',
  empty_completion: 'O assistente respondeu em branco. Tente de novo — ou deixe o career-ops fazer, sem chave.',
  invalid_json: 'A resposta veio incompleta. Tente de novo — ou deixe o career-ops fazer, sem chave.',
  refused:
    'O assistente não respondeu a este texto. Revise a descrição da vaga ou deixe o career-ops fazer, sem chave.',
  latex_failed: 'Não consegui compilar o PDF em LaTeX agora. Baixei o PDF padrão, legível pelo sistema de triagem.',
  invalid_latex:
    'Não consegui montar o PDF em LaTeX deste currículo. Baixei o PDF padrão, legível pelo sistema de triagem.',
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
  // O detalhe que o serviço mandou é interno: nunca aparece para a pessoa.
  if (MESSAGES[error?.code]) return t(MESSAGES[error.code]);
  if (error?.code === 'kit_failed') return t('Não consegui abrir o kit. {detail}', { detail: error.message || '' });
  if (error?.code === 'tool_error' && error.message) return error.message;
  return t(fallback);
}
