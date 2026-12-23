import { useState } from 'react';
import { acceptResumeAnswer, copyResumeRequest } from '../../../application/assistant.js';
import { guarded } from '../../../application/feedback.js';
import { Field, hintId } from '../../components/basics.jsx';
import { useAiStatus } from './AiRequirements.jsx';

/** Para quem usa o Muse, o Claude ou o ChatGPT no site deles, com o plano que já tem: não precisa de chave. */
export function OwnAi({ job }) {
  const { isBlocked } = useAiStatus(job);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const submit = guarded(async () => {
    if (await acceptResumeAnswer(job, answer)) return;
    setError('Cole a resposta inteira do assistente. Se não der, feche isto e deixe o JobPulse fazer, de graça.');
    document.getElementById('fResposta').focus();
  });
  return (
    <details className="minha-ia">
      <summary>Usar o assistente que já tenho, sem chave</summary>
      <div className="pilha">
        <ol className="passos">
          <li>Copie o pedido. Ele leva a vaga e o seu currículo.</li>
          <li>Cole no assistente que você já usa: Muse, Claude, ChatGPT ou outro.</li>
          <li>Copie a resposta e cole abaixo.</li>
        </ol>
        <div className="linha">
          <button id="bCopiarPedido" disabled={isBlocked} onClick={() => copyResumeRequest(job)}>
            Copiar pedido
          </button>
        </div>
        <Field
          id="fResposta"
          label="Resposta do assistente"
          hint="O app confere os números e as tecnologias com o seu currículo."
        >
          <textarea
            id="fResposta"
            rows="5"
            aria-describedby={hintId('fResposta')}
            aria-invalid={!!error}
            value={answer}
            onChange={(event) => {
              setAnswer(event.target.value);
              setError('');
            }}
          />
        </Field>
        <p className="erro" role="alert">
          {error}
        </p>
        <div className="linha">
          <button id="bUsarResposta" disabled={isBlocked} onClick={submit}>
            Usar esta resposta
          </button>
        </div>
      </div>
    </details>
  );
}
