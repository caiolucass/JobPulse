import { useEffect } from 'react';
import { clearAlerts, deleteAlert, markAllAsRead, markAsRead } from '../../application/alerts.js';
import { confirm, guarded, toast } from '../../application/feedback.js';
import { t } from '../../application/i18n.js';
import {
  clearNotifications,
  deleteNotification,
  loadNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../application/notifications.js';
import { useStore } from '../../application/store.js';
import { ListItem } from '../components/motion.jsx';
import { ScreenReaderText } from '../components/basics.jsx';
import { formatDateTime } from '../formatting.js';

const MAX_ALERTS = 100;

/** Junta os avisos do app com o histórico do servidor, do mais novo para o mais velho. */
function mergeAlerts(alerts, notifications) {
  const fromApp = alerts.map((alert) => ({
    key: 'app-' + alert.id,
    title: alert.tipo === 'cv' ? t('Novo currículo') : t('Possível match'),
    text: alert.texto,
    at: alert.criado,
    read: alert.lido,
    jobId: alert.vagaId,
    markRead: () => markAsRead(alert),
    remove: () => deleteAlert(alert),
  }));
  const fromServer = notifications.map((item) => ({
    key: 'srv-' + item.id,
    title: item.title,
    text: item.body,
    at: item.createdAt,
    read: item.read,
    jobId: item.route?.startsWith('vaga-') ? item.route.slice('vaga-'.length) : '',
    markRead: () => markNotificationRead(item),
    remove: () => deleteNotification(item),
  }));
  return [...fromApp, ...fromServer].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MAX_ALERTS);
}

const Alert = ({ alert, hasJob, index }) => (
  <ListItem index={index} className={'recado-aviso' + (alert.read ? '' : ' novo')}>
    <div>
      <strong>{alert.title}</strong>
      {!alert.read && <ScreenReaderText>{t(', não lido')}</ScreenReaderText>}
      {alert.text && <p>{alert.text}</p>}
      <p className="s">{formatDateTime(alert.at)}</p>
    </div>
    <div className="acoes">
      {hasJob ? (
        <a className="btn" href={'#vaga-' + alert.jobId} onClick={() => alert.markRead().catch(() => {})}>
          {t('Ver vaga')}
          <ScreenReaderText>: {alert.text || alert.title}</ScreenReaderText>
        </a>
      ) : (
        !alert.read && (
          <button onClick={guarded(alert.markRead)}>
            {t('Marcar como lido')}
            <ScreenReaderText>: {alert.title}</ScreenReaderText>
          </button>
        )
      )}
      <button className="perigo" onClick={guarded(alert.remove)}>
        {t('Apagar')}
        <ScreenReaderText>: {alert.title}</ScreenReaderText>
      </button>
    </div>
  </ListItem>
);

const NoAlerts = () => (
  <li className="vazio">
    <h2>{t('Nenhum aviso ainda')}</h2>
    <p>{t('Eles aparecem quando chega uma vaga que combina ou quando um currículo fica pronto.')}</p>
  </li>
);

export function AlertsPage() {
  const { alerts, notifications, jobs, loaded } = useStore();
  useEffect(() => {
    loadNotifications();
  }, []);
  const items = mergeAlerts(alerts, notifications);
  const jobIds = new Set(jobs.map((job) => job.id));
  const hasUnread = items.some((alert) => !alert.read);
  const readAll = guarded(async () => {
    await Promise.all([markAllAsRead(), markAllNotificationsRead()]);
    document.getElementById('h-avisos')?.focus(); // o botão some: o foco não pode se perder
  });
  const clearAll = guarded(async () => {
    const ok = await confirm(
      'Limpar os avisos?',
      'Todos os avisos desta tela serão apagados, lidos e não lidos. Suas vagas, currículos e preferências ficam.',
      'Limpar avisos',
    );
    if (!ok) return;
    await Promise.all([clearAlerts(), clearNotifications()]);
    toast(t('Avisos apagados.'));
    document.getElementById('h-avisos')?.focus();
  });
  return (
    <section className="pagina" aria-labelledby="h-avisos">
      <div className="cab">
        <h1 id="h-avisos" tabIndex={-1}>
          {t('Avisos')}
        </h1>
        <div className="acoes">
          {hasUnread && <button onClick={readAll}>{t('Marcar todos como lidos')}</button>}
          {!!items.length && (
            <button className="perigo" onClick={clearAll}>
              {t('Limpar avisos')}
            </button>
          )}
        </div>
      </div>
      <ul id="avisos" className="cartoes">
        {items.map((alert, index) => (
          <Alert key={alert.key} index={index} alert={alert} hasJob={jobIds.has(alert.jobId)} />
        ))}
        {!items.length && loaded.avisos && <NoAlerts />}
      </ul>
    </section>
  );
}
