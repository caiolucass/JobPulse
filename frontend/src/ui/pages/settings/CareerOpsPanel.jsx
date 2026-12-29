import { useState } from 'react';
import { managePermissions, scanPortals, searchGupy, syncCareerOps } from '../../../application/careerOps.js';
import { t } from '../../../application/i18n.js';
import { IS_CLAUDE, useStore } from '../../../application/store.js';
import { Field, Message, Panel } from '../../components/basics.jsx';

const WORKPLACES = [
  ['', 'Qualquer'],
  ['remote', 'Remoto'],
  ['hybrid', 'Híbrido'],
  ['on-site', 'Presencial'],
];

function GupySearch() {
  const { busy } = useStore();
  const [title, setTitle] = useState('');
  const [workplace, setWorkplace] = useState('');
  const handleSubmit = (event) => {
    event.preventDefault();
    searchGupy(title, workplace);
  };
  return (
    <form className="pilha" onSubmit={handleSubmit}>
      <h3>{t('Buscar na Gupy')}</h3>
      <div className="linha">
        <Field id="termo" label={t('Cargo')} className="cresce">
          <input
            id="termo"
            placeholder={t('java sênior')}
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </Field>
        <Field id="modo" label={t('Modelo')}>
          <select id="modo" value={workplace} onChange={(event) => setWorkplace(event.target.value)}>
            {WORKPLACES.map(([value, name]) => (
              <option key={value} value={value}>
                {t(name)}
              </option>
            ))}
          </select>
        </Field>
        <button disabled={!!busy.gupy}>{t('Buscar')}</button>
      </div>
      <Message place="gupy" id="msgGupy" />
    </form>
  );
}

export function CareerOpsPanel() {
  const { kitStatus, kitBlocked, busy } = useStore();
  if (!IS_CLAUDE)
    return (
      <Panel id="kit" title={t('Já funciona, sem conectar nada')}>
        <p>
          {t(
            'Sem conectar nada, o JobPulse usa o método do career-ops, a fonte do projeto. Aqui no site, o JobPulse usa o método dele com o currículo salvo na sua conta: analisar a vaga, gerar o currículo e preparar a candidatura funcionam aqui mesmo, sem copiar e colar em outro lugar.',
          )}
        </p>
        <p className="s">
          {t(
            'O que só roda no seu computador, com o programa do JobPulse aberto no computador, é a parte que mexe nos arquivos do seu career-ops: sincronizar vagas e perfil com ele, varrer os portais configurados lá e salvar o currículo gerado lá, com a conferência de fatos dele. O site não alcança esses arquivos, então o perfil salvo na sua conta e o perfil do seu career-ops só se encontram por lá.',
          )}
        </p>
      </Panel>
    );
  return (
    <Panel id="kit" title={t('No seu computador')}>
      <p className="s" role="status">
        {t(kitStatus)}
      </p>
      <div className="linha">
        <button id="bSinc" disabled={!!busy.kit} onClick={syncCareerOps}>
          {t('Sincronizar')}
        </button>
        <button disabled={!!busy.kit} onClick={scanPortals}>
          {t('Varrer portais')}
        </button>
        {kitBlocked && <button onClick={managePermissions}>{t('Permissões do app')}</button>}
      </div>
      <Message place="kit" id="msgCo" />
      <GupySearch />
    </Panel>
  );
}
