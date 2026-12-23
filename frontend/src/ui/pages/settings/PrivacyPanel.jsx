import { refreshAppFiles } from '../../../application/appCache.js';
import { t } from '../../../application/i18n.js';
import { useStore } from '../../../application/store.js';
import { Message, Panel } from '../../components/basics.jsx';

const STORED = [
  {
    name: 'Sessão',
    detail: '__Host-radar',
    purpose: 'Mantém você na conta. Nenhum código da página consegue ler.',
    duration: '7 dias sem uso, 30 no máximo',
  },
  {
    name: 'Proteção de envio',
    detail: 'XSRF-TOKEN',
    purpose: 'Impede que outro site grave algo em seu nome.',
    duration: 'até fechar o navegador',
  },
  {
    name: 'Preferências',
    detail: 'radar-preferencias',
    purpose: 'Lembra tema, tamanho do texto, animações e se você já viu o aviso de cookies.',
    duration: '1 ano',
  },
];

export function PrivacyPanel() {
  const { busy } = useStore();
  return (
    <Panel id="cookies" title={t('Cookies e cache')}>
      <p>
        {t(
          'Usamos só cookies necessários, todos deste site. Não há cookie de publicidade nem de medição, e nada é compartilhado com terceiros.',
        )}
      </p>
      <dl className="cookies">
        {STORED.map(({ name, detail, purpose, duration }) => (
          <div key={detail}>
            <dt>
              {t(name)} <code>{detail}</code>
            </dt>
            <dd>{t(purpose)}</dd>
            <dd className="s">{t('Dura {duration}.', { duration: t(duration) })}</dd>
          </div>
        ))}
      </dl>
      <p>
        {t(
          'O cache guarda os arquivos do app neste aparelho, para abrir rápido e sem internet. Se algo parecer desatualizado, limpe. Suas vagas e seus currículos não são apagados.',
        )}
      </p>
      <div className="linha">
        <button id="bLimparCache" disabled={!!busy.cache} onClick={refreshAppFiles}>
          {t('Limpar cache do app')}
        </button>
      </div>
      <Message place="cache" id="msgCache" />
    </Panel>
  );
}
