import { useEffect } from 'react';
import {
  changeDigest,
  deleteAccount,
  importDeviceData,
  loadSignIns,
  sendTestEmail,
  signOut,
  signOutEverywhere,
  syncAccount,
} from '../../../application/account.js';
import { guarded } from '../../../application/feedback.js';
import { useStore } from '../../../application/store.js';
import { Message, Panel } from '../../components/basics.jsx';
import { formatDateTime } from '../../formatting.js';

const PROVIDERS = { google: 'Google', linkedin: 'LinkedIn' };

function DigestSettings() {
  const { account, busy } = useStore();
  return (
    <div className="pilha">
      <h3>E-mail de vagas compatíveis</h3>
      <p className="s">
        Nos dias úteis de manhã, busca na Gupy pelos cargos do seu perfil e envia o que combina. Se nada combinar, não
        envia.
      </p>
      <label className="marca-caixa" htmlFor="emailAvisos">
        <input
          id="emailAvisos"
          type="checkbox"
          checked={!!account.digestActive}
          onChange={(event) => changeDigest(event.target.checked)}
        />{' '}
        Receber por e-mail
      </label>
      <div className="linha">
        <button disabled={!!busy['test-email']} onClick={sendTestEmail}>
          Enviar um teste
        </button>
      </div>
    </div>
  );
}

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
        <button disabled={!!busy.account} onClick={syncAccount}>
          Sincronizar agora
        </button>
        {hasDeviceData && <button onClick={guarded(importDeviceData)}>Trazer o que está só neste aparelho</button>}
      </div>
      {account.features?.email && <DigestSettings />}
      {signIns?.length > 0 && <RecentSignIns signIns={signIns} />}
      <div className="linha">
        <button onClick={guarded(signOut)}>Sair</button>
        <button onClick={guarded(signOutEverywhere)}>Sair de todos os aparelhos</button>
        <button className="perigo" onClick={guarded(deleteAccount)}>
          Apagar conta
        </button>
      </div>
      <Message place="account" id="msgConta" />
    </Panel>
  );
}
