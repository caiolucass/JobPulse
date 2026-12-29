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
import { t } from '../../../application/i18n.js';
import { useStore } from '../../../application/store.js';
import { isAdmin, roleLabel } from '../../../domain/roles.js';
import { Icon } from '../../components/Icon.jsx';
import { Message, Panel } from '../../components/basics.jsx';
import { formatDateTime } from '../../formatting.js';

const PROVIDERS = { google: 'Google', github: 'GitHub', linkedin: 'LinkedIn', pessoal: 'E-mail e senha' };

const RecentSignIns = ({ signIns }) => (
  <details className="acessos-recentes">
    <summary>{t('Últimos acessos')}</summary>
    <ul className="itens">
      {signIns.map(({ at, device, provider }) => (
        <li key={at}>
          {t('{date}, {device}, com {provider}', {
            date: formatDateTime(at),
            device,
            provider: PROVIDERS[provider] ?? provider,
          })}
        </li>
      ))}
    </ul>
  </details>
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
    <Panel id="conta" title={t('Sua conta')}>
      <p>{t('Você entrou como {name}{email}.', { name: user.name ? user.name + ', ' : '', email: user.email })}</p>
      <p>
        <span className={'papel' + (isAdmin(user) ? ' papel-adm' : '')}>{t(roleLabel(user))}</span>{' '}
        {isAdmin(user)
          ? t('Você é o administrador desta instalação; a entrada está aberta para qualquer conta confirmada.')
          : t('Sua conta vê só as suas vagas, currículos e avisos.')}
      </p>
      <div className="linha">
        <button
          className={'sincronizar' + (busy.account ? ' girando' : '')}
          disabled={!!busy.account}
          aria-busy={!!busy.account}
          onClick={syncAccount}
        >
          <Icon name="sync" />
          {busy.account ? t('Sincronizando…') : t('Sincronizar agora')}
        </button>
        {hasDeviceData && (
          <button onClick={guarded(importDeviceData)}>{t('Trazer o que está só neste aparelho')}</button>
        )}
      </div>
      {signIns?.length > 0 && <RecentSignIns signIns={signIns} />}
      <div className="linha">
        <button disabled={!!busy.signOut} onClick={guarded(signOut)}>
          {busy.signOut ? t('Saindo…') : t('Sair')}
        </button>
        <button disabled={!!busy.signOut} onClick={guarded(goToLogin)}>
          {t('Trocar conta')}
        </button>
        <button onClick={guarded(signOutEverywhere)}>{t('Sair de todos os aparelhos')}</button>
      </div>
      <Message place="account" id="msgConta" />
      <details>
        <summary>{t('Encerrar a conta')}</summary>
        <p>{t('Apaga do servidor e deste aparelho suas vagas, currículos, textos e avisos.')}</p>
        <button className="perigo" onClick={guarded(deleteAccount)}>
          {t('Apagar conta')}
        </button>
      </details>
    </Panel>
  );
}
