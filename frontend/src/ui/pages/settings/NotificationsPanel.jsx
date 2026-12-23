import { useEffect } from 'react';
import { changePreference } from '../../../application/appearance.js';
import { isEnglish, t } from '../../../application/i18n.js';
import { install, isAppInstalled, refreshInstallation } from '../../../application/installation.js';
import {
  changeDigest,
  changePush,
  playNotificationSound,
  refreshPush,
  sendTest,
  syncNotificationPreferences,
  vibrateNow,
} from '../../../application/notifications.js';
import { useStore } from '../../../application/store.js';
import { diagnoseNotifications } from '../../../domain/notificationHealth.js';
import { InstallSteps } from '../../components/InstallButton.jsx';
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

/** Instalar aqui dentro, no contexto do aviso: é o que destrava a notificação no iPhone. */
function InstallForAlerts({ push }) {
  const { installation } = useStore();
  const { steps, edgeUrl, canInstall } = installation;
  if (!['needs-install', 'unsupported'].includes(push) || (!steps && !canInstall)) return null;
  return (
    <div>
      <h3>{t('Instalar para receber o aviso')}</h3>
      {canInstall ? (
        <div className="linha">
          <button className="p" onClick={install}>
            {t('Instalar o JobPulse')}
          </button>
        </div>
      ) : (
        <InstallSteps steps={steps} edgeUrl={edgeUrl} />
      )}
      <p className="s">
        {t('Depois de instalar, abra o JobPulse pelo ícone novo e volte aqui para ligar a notificação.')}
      </p>
    </div>
  );
}

function Diagnosis({ push, emailOn, emailAvailable, preferences }) {
  const findings = diagnoseNotifications({
    push,
    emailOn,
    emailAvailable,
    soundOn: preferences.sound !== 'off',
    vibrationOn: preferences.vibration !== 'off',
    installed: isAppInstalled(),
  });
  return (
    <div id="diagnosticoAvisos">
      <h3>{t('Por que um aviso pode não chegar?')}</h3>
      <ul>
        {findings.map(({ id, pt, en }) => {
          const text = isEnglish() ? en : pt;
          return (
            <li key={id}>
              <strong>{text.title}</strong> {text.next}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function NotificationsPanel() {
  const { account, push, busy, preferences } = useStore();
  const isSignedIn = !!account?.user;
  useEffect(() => {
    if (isSignedIn) {
      refreshPush();
      refreshInstallation();
    }
  }, [isSignedIn]);
  if (!isSignedIn) return null;
  const hasEmail = !!account.features?.email;
  const emailOn = hasEmail && !!account.digestActive;
  return (
    <Panel id="notificacoes" title={t('Avisos de vagas compatíveis')}>
      <p>
        {t(
          'O que chega: vagas que combinam com o seu perfil, buscadas nos dias úteis de manhã na Gupy e no Jobicy, mesmo com o app fechado. Se nada combinar, não chega aviso. Tudo fica guardado na central de Avisos, no sino.',
        )}
      </p>
      <Checkbox
        id="pushAvisos"
        label={t('Notificação neste aparelho')}
        checked={push === 'on'}
        disabled={!!busy.push || !['on', 'off'].includes(push)}
        hint={t(PUSH_HINTS[push] || 'Chega mesmo com o app fechado, neste aparelho.')}
        onChange={changePush}
      />
      <InstallForAlerts push={push} />
      <Checkbox
        id="emailAvisos"
        label={t('E-mail nos dias úteis')}
        checked={emailOn}
        disabled={!hasEmail}
        hint={t(
          hasEmail
            ? 'O mesmo resumo, por e-mail. Se não achar, veja o spam.'
            : 'O envio de e-mail não está disponível agora.',
        )}
        onChange={changeDigest}
      />
      <Checkbox
        id="somAvisos"
        label={t('Som ao chegar aviso')}
        checked={preferences.sound !== 'off'}
        hint={t(
          'Com o app aberto, o som é nosso. Com ele fechado, pedimos som ao aparelho; desligado, pedimos silêncio — e aí o aviso fechado também não vibra. Volume e modo silencioso do aparelho mandam.',
        )}
        onChange={(active) => {
          changePreference('sound', active ? '' : 'off');
          syncNotificationPreferences();
          if (active) playNotificationSound();
        }}
      />
      <Checkbox
        id="vibracaoAvisos"
        label={t('Vibrar ao chegar aviso')}
        checked={preferences.vibration !== 'off'}
        hint={t(
          'Pedimos a vibração ao aparelho, com o app aberto ou fechado. Alguns aparelhos, como o iPhone, ignoram o pedido do site: confira a vibração nos ajustes dele.',
        )}
        onChange={(active) => {
          changePreference('vibration', active ? '' : 'off');
          syncNotificationPreferences();
          if (active) vibrateNow();
        }}
      />
      {(push === 'on' || emailOn) && (
        <div className="linha">
          <button id="bTestarAviso" disabled={!!busy['test-notification']} onClick={sendTest}>
            {t('Enviar um teste')}
          </button>
        </div>
      )}
      <Message place="notifications" id="msgNotificacoes" />
      <Diagnosis push={push} emailOn={emailOn} emailAvailable={hasEmail} preferences={preferences} />
    </Panel>
  );
}
