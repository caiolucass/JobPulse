import { useEffect } from 'react';
import { changePreference } from '../../../application/appearance.js';
import { t } from '../../../application/i18n.js';
import {
  changeDigest,
  changePush,
  playNotificationSound,
  refreshPush,
  sendTest,
} from '../../../application/notifications.js';
import { useStore } from '../../../application/store.js';
import { Message, Panel } from '../../components/basics.jsx';

const PUSH_HINTS = {
  blocked: 'As notificações estão bloqueadas. Libere nas permissões deste site, no navegador, e volte aqui.',
  'needs-install': 'No iPhone ou iPad, adicione o app à Tela de Início e abra por lá para ligar as notificações.',
  unsupported: 'Este navegador não recebe notificações.',
};

const Checkbox = ({ id, label, checked, disabled, hint, onChange }) => (
  <div>
    <label className="marca-caixa" htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-describedby={hint && 'd-' + id}
        onChange={(event) => onChange(event.target.checked)}
      />{' '}
      {label}
    </label>
    {hint && (
      <p className="s" id={'d-' + id}>
        {hint}
      </p>
    )}
  </div>
);

export function NotificationsPanel() {
  const { account, push, busy, preferences } = useStore();
  const isSignedIn = !!account?.user;
  useEffect(() => {
    if (isSignedIn) refreshPush();
  }, [isSignedIn]);
  if (!isSignedIn) return null;
  const hasEmail = !!account.features?.email;
  return (
    <Panel id="notificacoes" title={t('Avisos de vagas compatíveis')}>
      <p>
        {t(
          'Nos dias úteis de manhã, o servidor busca na Gupy e no Jobicy pelos cargos do seu perfil e avisa do que combina, mesmo com o app fechado. Se nada combinar, não avisa.',
        )}
      </p>
      <Checkbox
        id="pushAvisos"
        label={t('Notificação neste aparelho')}
        checked={push === 'on'}
        disabled={!!busy.push || !['on', 'off'].includes(push)}
        hint={PUSH_HINTS[push] && t(PUSH_HINTS[push])}
        onChange={changePush}
      />
      <Checkbox
        id="emailAvisos"
        label={t('E-mail')}
        checked={hasEmail && !!account.digestActive}
        disabled={!hasEmail}
        hint={hasEmail ? null : t('O envio de e-mail não está disponível agora.')}
        onChange={changeDigest}
      />
      <Checkbox
        id="somAvisos"
        label={t('Som quando chega aviso com o app aberto')}
        checked={preferences.sound !== 'off'}
        hint={t('Com o app fechado, quem decide o som é o aparelho: confira o volume e o modo silencioso dele.')}
        onChange={(active) => {
          changePreference('sound', active ? '' : 'off');
          if (active) playNotificationSound();
        }}
      />
      {(push === 'on' || (hasEmail && account.digestActive)) && (
        <div className="linha">
          <button id="bTestarAviso" disabled={!!busy['test-notification']} onClick={sendTest}>
            {t('Enviar um teste')}
          </button>
        </div>
      )}
      <Message place="notifications" id="msgNotificacoes" />
    </Panel>
  );
}
