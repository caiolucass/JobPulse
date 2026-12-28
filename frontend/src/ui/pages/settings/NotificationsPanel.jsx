import { useEffect, useRef, useState } from 'react';
import Clock from 'react-clock';
import TimePicker from 'react-time-picker';
import 'react-clock/dist/Clock.css';
import 'react-time-picker/dist/TimePicker.css';
import { changePreference } from '../../../application/appearance.js';
import { isEnglish, t } from '../../../application/i18n.js';
import { install, isAppInstalled, isAppleMobile, refreshInstallation } from '../../../application/installation.js';
import {
  changeDigest,
  changeNotificationPreference,
  changePush,
  notificationPreferencesOf,
  optInWhatsApp,
  playNotificationSound,
  refreshPush,
  refreshWhatsApp,
  resendWhatsApp,
  revokeWhatsApp,
  sendTest,
  syncNotificationPreferences,
  verifyWhatsApp,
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

function Diagnosis({ push, emailOn, emailAvailable, whatsappOn, preferences }) {
  const findings = diagnoseNotifications({
    push,
    emailOn,
    emailAvailable,
    whatsappOn,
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

/**
 * Relógio clicável: tocar num número escolhe a hora. O mostrador é o
 * react-clock (mesma lib do campo); os números são botões de verdade por
 * cima dele, em dois períodos (0h–11h e 12h–23h) para caber alvo de toque
 * de 44 px sem ambiguidade de manhã/tarde. Só a hora vale, como no campo.
 */
function SummaryClock({ hour, onPick }) {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState(hour >= 12 ? 12 : 0);
  const rootRef = useRef(null);
  const toggleRef = useRef(null);
  useEffect(() => setPeriod(hour >= 12 ? 12 : 0), [hour]);
  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        const focusInside = rootRef.current?.contains(document.activeElement);
        setOpen(false);
        if (focusInside) toggleRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div
      className="relogio-clicavel"
      ref={rootRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={toggleRef}
        type="button"
        className="relogio-botao"
        aria-expanded={open}
        aria-controls="painelRelogioResumo"
        aria-label={t(open ? 'Fechar relógio' : 'Abrir relógio')}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        </svg>
      </button>
      {open && (
        <div
          className="relogio-painel"
          id="painelRelogioResumo"
          role="group"
          aria-label={t('Horário do resumo nos dias úteis')}
        >
          <div className="relogio-periodos" role="group" aria-label={t('Período do dia')}>
            {[0, 12].map((base) => (
              <button key={base} type="button" aria-pressed={period === base} onClick={() => setPeriod(base)}>
                {base}h–{base + 11}h
              </button>
            ))}
          </div>
          <div className="relogio-mostrador">
            <div className="relogio-face" aria-hidden="true">
              <Clock
                value={`${String(hour).padStart(2, '0')}:00`}
                renderNumbers={false}
                renderHourHand={period === (hour >= 12 ? 12 : 0)}
                renderMinuteHand={false}
                renderSecondHand={false}
                locale={isEnglish() ? 'en-US' : 'pt-BR'}
              />
            </div>
            {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((position) => {
              const value = period + (position % 12);
              return (
                <button
                  key={position}
                  type="button"
                  className={`relogio-numero pos-${position}`}
                  aria-pressed={hour === value}
                  aria-label={`${t('Escolher')} ${value}h`}
                  onClick={() => onPick(value)}
                >
                  {value}
                </button>
              );
            })}
          </div>
          <p className="s">{t('Toque num número para escolher e guardar a hora.')}</p>
          <button
            type="button"
            className="p relogio-pronto"
            onClick={() => {
              setOpen(false);
              toggleRef.current?.focus();
            }}
          >
            {t('Pronto')}
          </button>
        </div>
      )}
    </div>
  );
}

/** O que a pessoa quer receber e a que horas, no fuso detectado neste aparelho. */
function TypesAndTime({ account }) {
  const choice = notificationPreferencesOf(account);
  const pickHour = (hour) => {
    if (Number.isInteger(hour) && hour >= 0 && hour <= 23) changeNotificationPreference('digestHour', hour);
  };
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
      <div
        className="campo-hora-resumo"
        role="group"
        aria-labelledby="rotuloHoraResumo"
        aria-describedby="d-horaResumo"
      >
        <span className="rotulo-campo" id="rotuloHoraResumo">
          {t('Horário do resumo nos dias úteis')}
        </span>
        <div className="linha-hora-resumo">
          <TimePicker
            id="horaResumo"
            className="relogio-resumo"
            value={`${String(choice.digestHour).padStart(2, '0')}:00`}
            format="HH:mm"
            maxDetail="minute"
            locale={isEnglish() ? 'en-US' : 'pt-BR'}
            clearIcon={null}
            disableClock
            required
            hourAriaLabel={t('Hora do resumo nos dias úteis')}
            minuteAriaLabel={t('Minutos')}
            nativeInputAriaLabel={t('Horário do resumo nos dias úteis')}
            onChange={(value) => pickHour(Number(String(value).slice(0, 2)))}
          />
          <SummaryClock hour={choice.digestHour} onPick={pickHour} />
        </div>
        <p className="s" id="d-horaResumo">
          {t('Só a hora conta: sai perto das')} {choice.digestHour}h, {t('dentro daquela hora, no seu fuso')} (
          {choice.timezone}). {t('Vale para a vaga que combina e para o resumo do dia.')}
        </p>
      </div>
    </section>
  );
}

/**
 * WhatsApp só com permissão explícita: número, consentimento marcado e código
 * de confirmação. Sem o envio configurado no servidor, aparece indisponível,
 * igual ao e-mail. Revogar vale na hora, aqui ou respondendo PARAR.
 */
function WhatsAppAlerts({ available, status, setStatus }) {
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const headingRef = useRef(null);
  const codeRef = useRef(null);
  const previousStatus = useRef(null);
  const currentStatus = status?.status;
  // Trocar de estado desmonta o botão focado: sem isto o foco cai no corpo
  // da página e quem navega por teclado recomeça do topo a cada passo.
  useEffect(() => {
    if (!currentStatus) return;
    if (previousStatus.current && previousStatus.current !== currentStatus) {
      if (currentStatus === 'pending') codeRef.current?.focus();
      else headingRef.current?.focus();
    }
    previousStatus.current = currentStatus;
  }, [currentStatus]);

  if (!available && status?.status !== 'active' && status?.status !== 'pending') {
    return (
      <div className="whatsapp-avisos">
        <h4>{t('WhatsApp')}</h4>
        <p className="s">{t('O envio pelo WhatsApp não está disponível agora.')}</p>
      </div>
    );
  }
  if (!status) {
    return (
      <div className="whatsapp-avisos">
        <h4>{t('WhatsApp')}</h4>
        <p className="s">{t('Conferindo…')}</p>
      </div>
    );
  }

  const step = async (action) => {
    setBusy(true);
    const next = await action();
    if (next) setStatus(next);
    setBusy(false);
  };

  return (
    <div className="whatsapp-avisos">
      <h4 ref={headingRef} tabIndex={-1}>
        {t('WhatsApp')}
      </h4>
      {status.status === 'active' ? (
        <>
          <p>
            {t('Ligado para')} {status.maskedPhone}.{' '}
            {t(
              'Os avisos chegam nos dias úteis, no horário que você escolheu. Para parar, toque abaixo ou responda PARAR no WhatsApp.',
            )}
          </p>
          <div className="linha">
            <button id="bPararWhatsApp" disabled={busy} onClick={() => step(revokeWhatsApp)}>
              {t('Parar de receber no WhatsApp')}
            </button>
          </div>
        </>
      ) : status.status === 'pending' ? (
        <>
          <p>
            {t('Enviamos um código para')} {status.maskedPhone}.{' '}
            {t(
              'Digite o código aqui para confirmar que o número é seu. Ele vale por 10 minutos e nunca deve ser compartilhado com ninguém. Sem confirmar, nenhum aviso sai.',
            )}
          </p>
          <div>
            <label htmlFor="codigoWhatsApp">{t('Código de confirmação')}</label>{' '}
            <input
              ref={codeRef}
              id="codigoWhatsApp"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              value={code}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && code.length === 6 && !busy) step(() => verifyWhatsApp(code));
              }}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
            />
          </div>
          <div className="linha">
            <button
              className="p"
              id="bConfirmarWhatsApp"
              disabled={busy || code.length !== 6}
              onClick={() => step(() => verifyWhatsApp(code))}
            >
              {t('Confirmar e ligar')}
            </button>
            <button id="bReenviarWhatsApp" disabled={busy} onClick={() => step(resendWhatsApp)}>
              {t('Enviar outro código')}
            </button>
            <button id="bCancelarWhatsApp" disabled={busy} onClick={() => step(revokeWhatsApp)}>
              {t('Cancelar')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="s">
            {t(
              'Só recebe quem pedir: informe seu número, marque a permissão e confirme o código que enviamos para ele. Chegam os tipos que você ligou acima: vaga que combina e resumo do dia. Sem custo para você, e seu número fica guardado só para esses avisos.',
            )}
          </p>
          <div>
            <label htmlFor="numeroWhatsApp">{t('Seu número de WhatsApp, com DDD')}</label>{' '}
            <input
              id="numeroWhatsApp"
              type="tel"
              autoComplete="tel"
              placeholder="(11) 98765-4321"
              value={phone}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && consent && phone.replace(/\D/g, '').length >= 10 && !busy)
                  step(() => optInWhatsApp(phone, consent));
              }}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>
          <Checkbox
            id="consentimentoWhatsApp"
            label={t(
              'Quero receber neste WhatsApp os avisos do JobPulse que escolhi acima (vaga que combina e resumo do dia), nos dias úteis e no horário que escolhi. Posso parar quando quiser, aqui ou respondendo PARAR.',
            )}
            checked={consent}
            onChange={setConsent}
          />
          <div className="linha">
            <button
              className="p"
              id="bLigarWhatsApp"
              disabled={busy || !consent || phone.replace(/\D/g, '').length < 10}
              onClick={() => step(() => optInWhatsApp(phone, consent))}
            >
              {t('Enviar código de confirmação')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function NotificationsPanel() {
  const { account, push, busy, preferences } = useStore();
  const [whatsappStatus, setWhatsappStatus] = useState(null);
  const isSignedIn = !!account?.user;
  const whatsappAvailable = !!account?.features?.whatsapp;
  useEffect(() => {
    if (isSignedIn) {
      refreshPush();
      refreshInstallation();
      refreshWhatsApp().then(setWhatsappStatus);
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
        <WhatsAppAlerts available={whatsappAvailable} status={whatsappStatus} setStatus={setWhatsappStatus} />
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
      <Diagnosis
        push={push}
        emailOn={emailOn}
        emailAvailable={hasEmail}
        whatsappOn={whatsappStatus?.status === 'active'}
        preferences={preferences}
      />
    </Panel>
  );
}
