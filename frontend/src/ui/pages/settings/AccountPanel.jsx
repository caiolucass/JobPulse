import { useEffect } from 'react';
import {
  deleteAccount,
  goToLogin,
  importDeviceData,
  loadSignIns,
  signOut,
  signOutEverywhere,
  syncAccount,
} from '../../../application/account.js';
import { guarded } from '../../../application/feedback.js';
import { useStore } from '../../../application/store.js';
import { Icon } from '../../components/Icon.jsx';
import { Message, Panel } from '../../components/basics.jsx';
import { formatDateTime } from '../../formatting.js';

const PROVIDERS = { google: 'Google', linkedin: 'LinkedIn' };

const RecentSignIns = ({ signIns }) => (
  <div className="pilha">
    <h3>Últimos acessos</h3>
    <ul className="itens">
      {signIns.map(({ at, device, provider }) => (
        <li key={at}>
          {formatDateTime(at)}, {device}, com {PROVIDERS[provider] ?? provider}
        </li>
      ))}
    </ul>
  </div>
);

export function AccountPanel() {
  const { account, hasDeviceData, busy, signIns } = useStore();
  const user = account?.user;
  const isSignedIn = !!user;
  useEffect(() => {
    if (isSignedIn) loadSignIns();
  }, [isSignedIn]);
  if (!user) return null;
  return (
    <Panel id="conta" title="Sua conta">
      <p>
        Você entrou como {user.name && user.name + ', '}
        {user.email}.
      </p>
      <div className="linha">
        <button
          className={'sincronizar' + (busy.account ? ' girando' : '')}
          disabled={!!busy.account}
          aria-busy={!!busy.account}
          onClick={syncAccount}
        >
          <Icon name="sync" />
          {busy.account ? 'Sincronizando…' : 'Sincronizar agora'}
        </button>
        {hasDeviceData && <button onClick={guarded(importDeviceData)}>Trazer o que está só neste aparelho</button>}
      </div>
      {signIns?.length > 0 && <RecentSignIns signIns={signIns} />}
      <div className="linha">
        <button disabled={!!busy.signOut} onClick={guarded(signOut)}>
          {busy.signOut ? 'Saindo…' : 'Sair'}
        </button>
        <button disabled={!!busy.signOut} onClick={guarded(goToLogin)}>
          Trocar conta
        </button>
        <button onClick={guarded(signOutEverywhere)}>Sair de todos os aparelhos</button>
      </div>
      <Message place="account" id="msgConta" />
      <details>
        <summary>Encerrar a conta</summary>
        <p>Apaga do servidor e deste aparelho suas vagas, currículos, textos e avisos.</p>
        <button className="perigo" onClick={guarded(deleteAccount)}>
          Apagar conta
        </button>
      </details>
    </Panel>
  );
}
