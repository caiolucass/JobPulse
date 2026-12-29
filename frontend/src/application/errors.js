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
  // Genérico de propósito: não diz qual função existe nem quem pode usá-la.
  forbidden: 'Você não tem permissão para fazer isso.',
  access_forbidden: 'Você não tem permissão para fazer isso.',
  invalid_request: 'Confira os dados e tente de novo.',
  invalid_prompt: 'Não consegui preparar esse pedido. Confira a vaga e tente de novo.',
  invalid_changes: 'Algumas mudanças não puderam ser salvas. Confira os dados e sincronize de novo.',
  invalid_body: 'Confira os dados e tente de novo.',
  sync_rejected:
    'Algumas mudanças não foram aceitas pelo servidor e continuam neste aparelho. Confira os dados e sincronize de novo.',
  invalid_email: 'Confira o e-mail: ele não parece válido.',
  email_already_allowed: 'Esse e-mail já está liberado.',
  email_protected: 'Esse e-mail não pode ser removido por aqui.',
  email_not_allowed: 'Esse e-mail não está na lista.',
  invalid_access_request: 'Confira nome, e-mail e motivo: algo não parece válido.',
  invalid_registration: 'Confira nome e e-mail: algo não parece válido.',
  weak_password: 'A senha precisa ter pelo menos 10 caracteres.',
  invalid_credentials: 'E-mail ou senha não conferem. Confira e tente de novo.',
  invalid_code: 'O código não confere ou já passou do prazo. Confira e tente de novo.',
  invalid_code_or_password:
    'Código ou senha não conferem. Confira e tente de novo; se cadastrou de novo, use o código e a senha mais recentes.',
  email_not_verified: 'Confirme o código que enviamos para o seu e-mail para entrar.',
  not_allowed:
    'Conta confirmada. Se ainda não foi liberado, o pedido de acesso foi enviado e avisamos por e-mail quando liberar.',
  too_many_attempts: 'Muitas tentativas. Espere alguns minutos e tente de novo.',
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
  whatsapp_unavailable: 'O envio pelo WhatsApp não está disponível agora.',
  whatsapp_consent_required: 'Marque a permissão para receber os avisos neste WhatsApp.',
  whatsapp_phone_invalid: 'Confira o número: use DDD e celular com 9 na frente, por exemplo (11) 98765-4321.',
  whatsapp_code_invalid: 'O código não confere ou já passou do prazo. Confira e tente de novo.',
  whatsapp_failed: 'A mensagem não saiu agora. ' + RETRY,
  push_failed: 'A notificação não saiu. Desligue e ligue de novo neste aparelho.',
  // assistente: toda falha diz onde arrumar e lembra a saída grátis
  ai_not_configured:
    'Falta terminar de conectar o assistente em Ajustes → Textos mais elaborados. Enquanto isso, o JobPulse continua fazendo de graça, sem conectar nada.',
  ai_invalid_key:
    'A chave foi recusada. Confira em Ajustes → Textos mais elaborados se copiou a chave inteira, sem espaços. Enquanto isso, o JobPulse continua fazendo de graça, sem conectar nada.',
  ai_unknown_model:
    'Essa versão não existe nesse serviço. Em Ajustes → Textos mais elaborados, toque em “Ver opções” e escolha uma da lista. Enquanto isso, o JobPulse continua fazendo de graça, sem conectar nada.',
  ai_no_credit:
    'Sua conta nesse serviço está sem saldo. Para continuar com ele, adicione saldo no site do serviço — a assinatura do Claude não cobre esse caminho. Enquanto isso, o JobPulse continua fazendo de graça, sem conectar nada.',
  ai_unreachable:
    'Não consegui falar com o assistente. Pode ser a internet, ou esse serviço não aceita ser chamado direto do navegador. Confira a conexão e tente de novo; se continuar, escolha outro caminho em Ajustes → Textos mais elaborados. Enquanto isso, o JobPulse continua fazendo de graça, sem conectar nada.',
  ai_unavailable:
    'O assistente respondeu com erro. ' +
    RETRY +
    ' Se continuar, escolha outro caminho em Ajustes → Textos mais elaborados. Enquanto isso, o JobPulse continua fazendo de graça, sem conectar nada.',
  ai_browser_not_ready:
    'O assistente do navegador ainda não está pronto neste aparelho (ele existe no Chrome de computador atualizado, com espaço e memória de sobra). Em Ajustes → Textos mais elaborados, toque em “Testar a conexão” para preparar, ou deixe o JobPulse fazer, de graça.',
  empty_completion: 'O assistente respondeu em branco. Tente de novo — ou deixe o JobPulse fazer, de graça.',
  invalid_json: 'A resposta veio incompleta. Tente de novo — ou deixe o JobPulse fazer, de graça.',
  refused: 'O assistente não respondeu a este texto. Revise a descrição da vaga ou deixe o JobPulse fazer, de graça.',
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
  // A mensagem bruta do kit/ferramenta é interna: nunca aparece para a pessoa.
  kit_failed: 'Não consegui falar com o kit neste computador. Confira se ele está ligado e tente de novo.',
  tool_error: 'Não consegui concluir isso. Tente de novo.',
  // app
  cancelled: 'Ação cancelada.',
  not_loaded: 'Espere as vagas carregarem e tente de novo.',
};

export function describeError(error, fallback = 'Não consegui salvar. Tente de novo.') {
  // O detalhe que o serviço, o kit ou a ferramenta mandou é interno: nunca
  // aparece para a pessoa, nem como parte da mensagem.
  if (MESSAGES[error?.code]) return t(MESSAGES[error.code]);
  return t(fallback);
}
