import { useEffect, useState } from 'react';
import { addAllowedEmail, loadAllowedEmails, removeAllowedEmail } from '../../../application/account.js';
import { guarded } from '../../../application/feedback.js';
import { useStore } from '../../../application/store.js';
import { Message, Panel } from '../../components/basics.jsx';

/** Só o dono vê este painel; o servidor confere de novo em cada pedido. */
export function AccessPanel() {
  const { account, allowedEmails } = useStore();
  const [email, setEmail] = useState('');
  const isOwner = !!account?.user?.owner;
  useEffect(() => {
    if (isOwner) loadAllowedEmails();
  }, [isOwner]);
  if (!isOwner) return null;

  const add = guarded(async () => {
    if (await addAllowedEmail(email.trim())) setEmail('');
  });

  return (
    <Panel id="acesso" title="Quem pode entrar">
      <p>Libere um e-mail e a pessoa já consegue entrar com ele, sem esperar nada. Remover vale na hora.</p>
      {allowedEmails && (
        <ul className="itens">
          {allowedEmails.map((entry) => (
            <li key={entry.email}>
              {entry.email}
              {entry.owner && ' (você)'}
              {entry.removable ? (
                <button onClick={guarded(() => removeAllowedEmail(entry.email))} aria-label={`Remover ${entry.email}`}>
                  Remover
                </button>
              ) : (
                !entry.owner && <span> — não sai por aqui</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="linha">
        <label htmlFor="novoEmail">E-mail para liberar</label>
        <input
          id="novoEmail"
          type="email"
          autoComplete="email"
          placeholder="pessoa@exemplo.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && add()}
        />
        <button className="p" disabled={!email.trim()} onClick={add}>
          Liberar
        </button>
      </div>
      <Message place="access" id="msgAcesso" />
    </Panel>
  );
}
