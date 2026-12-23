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
import { Message, Panel } from '../../components/basics.jsx';
import { formatDateTime } from '../../formatting.js';

/** Só o dono vê este painel; o servidor confere de novo em cada pedido. */
export function AccessPanel() {
  const { account, accessRequests, allowedEmails } = useStore();
  const [email, setEmail] = useState('');
  const isOwner = !!account?.user?.owner;
  useEffect(() => {
    if (isOwner) {
      loadAllowedEmails();
      loadAccessRequests();
    }
  }, [isOwner]);
  if (!isOwner) return null;

  const add = guarded(async () => {
    if (await addAllowedEmail(email.trim())) setEmail('');
  });

  return (
    <Panel id="acesso" title={t('Quem pode entrar')}>
      <p>{t('Libere um e-mail e a pessoa já consegue entrar com ele, sem esperar nada. Remover vale na hora.')}</p>
      <h3>{t('Pedidos esperando')}</h3>
      {accessRequests && accessRequests.length === 0 && <p>{t('Nenhum pedido esperando agora.')}</p>}
      {accessRequests && accessRequests.length > 0 && (
        <ul className="itens">
          {accessRequests.map((request) => (
            <li key={request.id}>
              <strong>{request.name}</strong> ({request.email}) — {request.reason}{' '}
              <span className="s">{formatDateTime(request.createdAt)}</span>{' '}
              <button
                className="p"
                onClick={guarded(() => approveAccessRequest(request))}
                aria-label={t('Aprovar pedido de {email}', { email: request.email })}
              >
                {t('Aprovar')}
              </button>{' '}
              <button
                onClick={guarded(() => rejectAccessRequest(request))}
                aria-label={t('Recusar pedido de {email}', { email: request.email })}
              >
                {t('Recusar')}
              </button>
            </li>
          ))}
        </ul>
      )}
      <h3>{t('Quem já pode entrar')}</h3>
      {allowedEmails && (
        <ul className="itens">
          {allowedEmails.map((entry) => (
            <li key={entry.email}>
              {entry.email}
              {entry.owner && t(' (você)')}
              {entry.removable ? (
                <button
                  onClick={guarded(() => removeAllowedEmail(entry.email))}
                  aria-label={t('Remover {email}', { email: entry.email })}
                >
                  {t('Remover')}
                </button>
              ) : (
                !entry.owner && <span>{t(' — não sai por aqui')}</span>
              )}
            </li>
          ))}
        </ul>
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
