import { useEffect, useState } from 'react';
import {
  addAllowedEmail,
  approveAccessRequest,
  loadAccessRequests,
  loadAllowedEmails,
  rejectAccessRequest,
  removeAllowedEmail,
} from '../../../application/account.js';
import { guarded } from '../../../application/feedback.js';
import { t } from '../../../application/i18n.js';
import { useStore } from '../../../application/store.js';
import { isAdmin } from '../../../domain/roles.js';
import { Message, Panel } from '../../components/basics.jsx';
import { formatDateTime } from '../../formatting.js';

/** Só o administrador vê este painel; o servidor confere de novo em cada pedido. */
export function AccessPanel() {
  const { account, accessRequests, allowedEmails } = useStore();
  const [email, setEmail] = useState('');
  const admin = isAdmin(account?.user);
  useEffect(() => {
    if (admin) {
      loadAllowedEmails();
      loadAccessRequests();
    }
  }, [admin]);
  if (!admin) return null;

  const add = guarded(async () => {
    if (await addAllowedEmail(email.trim())) setEmail('');
  });

  return (
    <Panel id="acesso" title={t('Administração')}>
      <p>{t('Só você, como administrador, vê esta parte. Usuário comum não vê a lista de e-mails liberados.')}</p>
      <p>{t('Libere um e-mail e a pessoa já consegue entrar com ele, sem esperar nada. Remover vale na hora.')}</p>
      <h3>{t('Pedidos esperando')}</h3>
      {accessRequests && accessRequests.length === 0 && <p>{t('Nenhum pedido esperando agora.')}</p>}
      {accessRequests && accessRequests.length > 0 && (
        <ul className="itens">
          {accessRequests.map((request) => (
            <li key={request.id} className="pedido-cartao">
              <span className="pedido-quem">
                <strong>{request.name}</strong>
                <span className="s">{request.email}</span>
              </span>
              {request.reason && <span className="pedido-motivo">{request.reason}</span>}
              <span className="s">{formatDateTime(request.createdAt)}</span>
              <span className="pedido-acoes">
                <button
                  className="p"
                  onClick={guarded(() => approveAccessRequest(request))}
                  aria-label={t('Aprovar pedido de {email}', { email: request.email })}
                >
                  {t('Aprovar')}
                </button>
                <button
                  onClick={guarded(() => rejectAccessRequest(request))}
                  aria-label={t('Recusar pedido de {email}', { email: request.email })}
                >
                  {t('Recusar')}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {allowedEmails && (
        <details className="lista-usuarios">
          <summary>{t('E-mails liberados ({count})', { count: allowedEmails.length })}</summary>
          <ul className="itens">
            {allowedEmails.map((entry) => (
              <li key={entry.email} className="email-cartao">
                <span className="email-liberado">
                  {entry.email}
                  {entry.owner && t(' (você)')}
                  {!entry.removable && !entry.owner && t(' — não sai por aqui')}
                </span>
                {entry.removable && (
                  <button
                    onClick={guarded(() => removeAllowedEmail(entry.email))}
                    aria-label={t('Remover {email}', { email: entry.email })}
                  >
                    {t('Remover')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="linha">
        <label htmlFor="novoEmail">{t('E-mail para liberar')}</label>
        <input
          id="novoEmail"
          type="email"
          autoComplete="email"
          placeholder={t('pessoa@exemplo.com')}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && add()}
        />
        <button className="p" disabled={!email.trim()} onClick={add}>
          {t('Liberar')}
        </button>
      </div>
      <Message place="access" id="msgAcesso" />
    </Panel>
  );
}
