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
import { NotificationsPanel } from './settings/NotificationsPanel.jsx';
import { ScreenReaderText } from '../components/basics.jsx';
import { formatDateTime } from '../formatting.js';

const MAX_ALERTS = 100;

/** Junta os avisos do app com o histórico do servidor, do mais novo para o mais velho. */
function mergeAlerts(alerts, notifications, jobIds) {
  const jobLink = (jobId) => (jobIds.has(jobId) ? { href: '#vaga-' + jobId, label: t('Ver vaga') } : null);
  const fromApp = alerts.map((alert) => ({
    key: 'app-' + alert.id,
    title: alert.tipo === 'cv' ? t('Novo currículo') : t('Nova vaga que combina com você'),
    text: alert.texto,
    at: alert.criado,
    read: alert.lido,
    link: jobLink(alert.vagaId),
    markRead: () => markAsRead(alert),
    remove: () => deleteAlert(alert),
  }));
  const fromServer = notifications.map((item) => ({
    key: 'srv-' + item.id,
    title: item.title,
    text: item.body,
    at: item.createdAt,
    read: item.read,
    // Aviso que aponta para Ajustes leva para lá.
    link:
      item.route === 'ajustes'
        ? { href: '#ajustes', label: t('Ver em Ajustes') }
        : jobLink(item.route?.startsWith('vaga-') ? item.route.slice('vaga-'.length) : ''),
    markRead: () => markNotificationRead(item),
    remove: () => deleteNotification(item),
  }));
  return [...fromApp, ...fromServer].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MAX_ALERTS);
}

const Alert = ({ alert, index, onRemove }) => (
  <ListItem index={index} className={'recado-aviso' + (alert.read ? '' : ' novo')}>
    <div>
      <strong>{alert.title}</strong>
      {!alert.read && <ScreenReaderText>{t(', não lido')}</ScreenReaderText>}
      {alert.text && <p>{alert.text}</p>}
      <p className="s">{formatDateTime(alert.at)}</p>
    </div>
    <div className="acoes">
      {alert.link ? (
        <a className="btn" href={alert.link.href} onClick={guarded(alert.markRead)}>
          {alert.link.label}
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
      <button className="perigo" onClick={guarded(() => onRemove(alert))}>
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
    <p>{t('Para começar a receber, ligue os avisos aqui embaixo.')}</p>
  </li>
);

export function AlertsPage() {
  const { alerts, notifications, jobs, loaded } = useStore();
  useEffect(() => {
    loadNotifications();
  }, []);
  const items = mergeAlerts(alerts, notifications, new Set(jobs.map((job) => job.id)));
  const hasUnread = items.some((alert) => !alert.read);
  const removeOne = async (alert) => {
    await alert.remove();
    // O botão some com o aviso: foco volta ao título, não se perde.
    document.getElementById('h-notificacoes')?.focus();
  };
  const readAll = guarded(async () => {
    // Servidor primeiro: se ele recusar, nada muda na tela e o erro aparece.
    await markAllNotificationsRead();
    await markAllAsRead();
    document.getElementById('h-notificacoes')?.focus(); // o botão some: o foco não pode se perder
  });
  const clearAll = guarded(async () => {
    const ok = await confirm(
      'Limpar os avisos?',
      'Todos os avisos desta tela serão apagados, lidos e não lidos. Suas vagas, currículos e preferências ficam.',
      'Limpar avisos',
    );
    if (!ok) return;
    // Servidor primeiro, e o aviso de sucesso só depois que ele confirma.
    await clearNotifications();
    await clearAlerts();
    toast(t('Avisos apagados.'));
    document.getElementById('h-notificacoes')?.focus();
  });
  return (
    <section className="pagina" aria-labelledby="h-notificacoes">
      <div className="cab">
        <h1 id="h-notificacoes" tabIndex={-1} data-editorial={t('sem ruído')}>
          {t('Notificações')}
        </h1>
        <div className="acoes">
          <button
            onClick={() => {
              document.getElementById('preferencias-avisos')?.scrollIntoView({ behavior: 'smooth' });
              document.getElementById('h-preferencias-avisos')?.focus({ preventScroll: true });
            }}
          >
            {t('Ligar ou mudar os avisos')}
          </button>
          {hasUnread && <button onClick={readAll}>{t('Marcar todos como lidos')}</button>}
          {(items.length > 0 || !loaded.avisos) && (
            <button className="perigo" onClick={clearAll}>
              {t('Limpar avisos')}
            </button>
          )}
        </div>
      </div>
      <ul id="avisos" className="cartoes">
        {items.map((alert, index) => (
          <Alert key={alert.key} index={index} alert={alert} onRemove={removeOne} />
        ))}
        {!items.length && !loaded.avisos && (
          <li className="vazio" role="status">
            <p>{t('Carregando avisos…')}</p>
          </li>
        )}
        {!items.length && loaded.avisos && <NoAlerts />}
      </ul>
      <NotificationsPanel />
    </section>
  );
}
