import { useState } from 'react';
import { managePermissions, scanPortals, searchGupy, syncCareerOps } from '../../../application/careerOps.js';
import { useStore } from '../../../application/store.js';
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
      <h3>Buscar na Gupy</h3>
      <div className="linha">
        <Field id="termo" label="Cargo" className="cresce">
          <input
            id="termo"
            placeholder="java sênior"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </Field>
        <Field id="modo" label="Modelo">
          <select id="modo" value={workplace} onChange={(event) => setWorkplace(event.target.value)}>
            {WORKPLACES.map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <button disabled={!!busy.gupy}>Buscar</button>
      </div>
      <Message place="gupy" id="msgGupy" />
    </form>
  );
}

export function CareerOpsPanel() {
  const { kitStatus, kitBlocked, busy } = useStore();
  return (
    <Panel id="kit" title="career-ops no computador">
      <p className="s" role="status">
        {kitStatus}
      </p>
      <div className="linha">
        <button id="bSinc" disabled={!!busy.kit} onClick={syncCareerOps}>
          Sincronizar
        </button>
        <button disabled={!!busy.kit} onClick={scanPortals}>
          Varrer portais
        </button>
        {kitBlocked && <button onClick={managePermissions}>Permissões do app</button>}
      </div>
      <Message place="kit" id="msgCo" />
      <GupySearch />
    </Panel>
  );
}
