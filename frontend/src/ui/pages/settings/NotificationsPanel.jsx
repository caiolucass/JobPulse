import { useEffect } from 'react';
import { changePreference } from '../../../application/appearance.js';
import { isEnglish, t } from '../../../application/i18n.js';
import { install, isAppInstalled, isAppleMobile, refreshInstallation } from '../../../application/installation.js';
import {
  changeDigest,
  changeNotificationPreference,
  changePush,
  notificationPreferencesOf,
  playNotificationSound,
  refreshPush,
  sendTest,
  syncNotificationPreferences,
  vibrateNow,
} from '../../../application/notifications.js';
import { useStore } from '../../../application/store.js';
import { NOTIFICATION_TYPES, diagnoseNotifications } from '../../../domain/notificationHealth.js';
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
    <section id="diagnosticoAvisos" className="grupo-ajuste" aria-labelledby="avisos-diagnostico">
      <h3 id="avisos-diagnostico">{t('Por que um aviso pode não chegar?')}</h3>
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
    </section>
  );
}

const TYPE_IDS = { matchedJobs: 'tipoVaga', resumeReady: 'tipoCurriculo', dailySummary: 'tipoResumo' };
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

/** O que a pessoa quer receber e a que horas, no fuso detectado neste aparelho. */
function TypesAndTime({ account }) {
  const choice = notificationPreferencesOf(account);
  return (
    <section className="grupo-ajuste" aria-labelledby="avisos-o-que">
      <h3 id="avisos-o-que">{t('O que você quer receber')}</h3>
      {NOTIFICATION_TYPES.map(({ id, pt, en }) => (
        <Checkbox
          key={id}
          id={TYPE_IDS[id]}
          label={isEnglish() ? en.label : pt.label}
          checked={!!choice[id]}
          hint={isEnglish() ? en.hint : pt.hint}
          onChange={(active) => changeNotificationPreference(id, active)}
        />
      ))}
      <div>
        <label htmlFor="horaResumo">{t('Horário do resumo nos dias úteis')}</label>{' '}
        <select
          id="horaResumo"
          value={choice.digestHour}
          aria-describedby="d-horaResumo"
          onChange={(event) => changeNotificationPreference('digestHour', Number(event.target.value))}
        >
          {HOURS.map((hour) => (
            <option key={hour} value={hour}>
              {hour}h
            </option>
          ))}
        </select>
        <p className="s" id="d-horaResumo">
          {t('Perto das')} {choice.digestHour}h, {t('dentro daquela hora, no seu fuso')} ({choice.timezone}).{' '}
          {t('Vale para a vaga que combina e para o resumo do dia.')}
        </p>
      </div>
    </section>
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
    <Panel id="preferencias-avisos" title={t('Como você quer ser avisado')}>
      <p>
        {t(
          'O que chega: os tipos que você ligar abaixo, buscados nos dias úteis nas fontes de vagas, mesmo com o app fechado. Tudo fica guardado aqui em Notificações.',
        )}
      </p>
      <TypesAndTime account={account} />
      <section className="grupo-ajuste" aria-labelledby="avisos-como">
        <h3 id="avisos-como">{t('Como chega')}</h3>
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
            'Com o app aberto, o som é nosso. Com ele fechado, o toque é do aparelho: o site só pede som ou silêncio, não escolhe o toque. Desligado, pedimos silêncio — e aí o aviso fechado também não vibra. Volume e modo silencioso do aparelho mandam.',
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
            isAppleMobile()
              ? 'Neste iPhone ou iPad, o aparelho pode ignorar o pedido de vibração do site. A gente pede, mas não depende dela para avisar: o aviso aparece na tela e fica aqui em Notificações. Confira a vibração nos ajustes do aparelho.'
              : 'Pedimos a vibração ao aparelho, com o app aberto ou fechado. Alguns aparelhos ignoram o pedido do site: confira a vibração nos ajustes dele.',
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
      </section>
      <Diagnosis push={push} emailOn={emailOn} emailAvailable={hasEmail} preferences={preferences} />
    </Panel>
  );
}
