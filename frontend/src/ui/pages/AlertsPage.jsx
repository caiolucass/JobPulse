import { markAllAsRead, markAsRead } from '../../application/alerts.js';
import { guarded } from '../../application/feedback.js';
import { useStore } from '../../application/store.js';
import { ListItem } from '../components/motion.jsx';
import { ScreenReaderText } from '../components/basics.jsx';
import { formatDateTime } from '../formatting.js';

const MAX_ALERTS = 100;

const Alert = ({ alert, hasJob, index }) => (
  <ListItem index={index} className={'recado-aviso' + (alert.lido ? '' : ' novo')}>
    <div>
      <strong>{alert.tipo === 'cv' ? 'Novo currículo' : 'Possível match'}</strong>
      {!alert.lido && <ScreenReaderText>, não lido</ScreenReaderText>}
      <p>{alert.texto}</p>
      <p className="s">{formatDateTime(alert.criado)}</p>
    </div>
    {hasJob && (
      <a className="btn" href={'#vaga-' + alert.vagaId} onClick={() => markAsRead(alert).catch(() => {})}>
        Ver vaga<ScreenReaderText>: {alert.texto}</ScreenReaderText>
      </a>
    )}
  </ListItem>
);

const NoAlerts = () => (
  <li className="vazio">
    <h2>Nenhum aviso ainda</h2>
    <p>Eles aparecem quando chega uma vaga que combina ou quando um currículo fica pronto.</p>
  </li>
);

export function AlertsPage() {
  const { alerts, jobs, loaded } = useStore();
  const newest = [...alerts].sort((a, b) => b.criado.localeCompare(a.criado)).slice(0, MAX_ALERTS);
  const jobIds = new Set(jobs.map((job) => job.id));
  const readAll = guarded(async () => {
    await markAllAsRead();
    document.getElementById('h-avisos')?.focus(); // o botão some: o foco não pode se perder
  });
  return (
    <section className="pagina" aria-labelledby="h-avisos">
      <div className="cab">
        <h1 id="h-avisos" tabIndex={-1}>
          Avisos
        </h1>
        {alerts.some((alert) => !alert.lido) && <button onClick={readAll}>Marcar todos como lidos</button>}
      </div>
      <ul id="avisos" className="cartoes">
        {newest.map((alert, index) => (
          <Alert key={alert.id} index={index} alert={alert} hasJob={jobIds.has(alert.vagaId)} />
        ))}
        {!newest.length && loaded.avisos && <NoAlerts />}
      </ul>
    </section>
  );
}
