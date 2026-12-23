import { useState } from 'react';
import { requestAccess } from '../../application/account.js';
import { describeError } from '../../application/errors.js';
import { t } from '../../application/i18n.js';
import { useStore } from '../../application/store.js';
import { CookieNotice } from '../components/CookieNotice.jsx';
import { EntryLayout } from '../components/EntryLayout.jsx';

const EXPIRED = 'Sua sessão acabou. Entre de novo; o que você mudou continua neste aparelho.';
const NOT_CONFIGURED = 'A entrada não está disponível agora. Tente de novo em alguns minutos.';

const Problem = ({ children }) => (
  <p className="msg ruim" role="alert">
    {children}
  </p>
);

const ServerUnreachable = () => (
  <>
    <Problem>{t('Não conseguimos falar com o JobPulse agora. Confira a internet e tente de novo.')}</Problem>
    <button className="p" onClick={() => location.reload()}>
      {t('Tentar de novo')}
    </button>
  </>
);

export function Providers({ providers, action = 'Entrar' }) {
  if (!providers.google && !providers.linkedin) return <Problem>{t(NOT_CONFIGURED)}</Problem>;
  return (
    <>
      {providers.google && (
        <a className="btn p" href="/api/login/google">
          {t('{action} com {provider}', { action: t(action), provider: 'Google' })}
        </a>
      )}
      {providers.linkedin && (
        <a className="btn" href="/api/login/linkedin">
          {t('{action} com {provider}', { action: t(action), provider: 'LinkedIn' })}
        </a>
      )}
    </>
  );
}

/** Quem recebe nome e e-mail é só a conta que tem botão nesta tela. */
const privacyNote = (providers) => {
  if (providers?.google && providers?.linkedin)
    return 'Não pedimos nem guardamos senha. Do Google ou do LinkedIn, recebemos só seu nome e seu e-mail.';
  if (providers?.google) return 'Não pedimos nem guardamos senha. Do Google, recebemos só seu nome e seu e-mail.';
  if (providers?.linkedin) return 'Não pedimos nem guardamos senha. Do LinkedIn, recebemos só seu nome e seu e-mail.';
  return '';
};

/** Quem ainda não foi liberado pede acesso aqui. Pedir não libera: a pessoa responsável avalia. */
function AccessRequestForm({ startOpen }) {
  const [open, setOpen] = useState(startOpen);
  const [fields, setFields] = useState({ name: '', email: '', reason: '', website: '' });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (event) => setFields((current) => ({ ...current, [key]: event.target.value }));
  const ready = fields.name.trim() && fields.email.trim() && fields.reason.trim();

  const send = async () => {
    setSending(true);
    setError('');
    try {
      await requestAccess({
        name: fields.name.trim(),
        email: fields.email.trim(),
        reason: fields.reason.trim(),
        website: fields.website,
      });
      setDone(true);
    } catch (failure) {
      setError(describeError(failure, t('Não conseguimos enviar agora. Tente de novo em alguns minutos.')));
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <p className="msg" role="status">
        {t('Pedido recebido. Se for aprovado, você conseguirá entrar com esse e-mail. Não precisa pedir de novo.')}
      </p>
    );
  }
  if (!open) {
    return (
      <p>
        <button className="btn" onClick={() => setOpen(true)}>
          {t('Ainda não tem acesso? Pedir acesso')}
        </button>
      </p>
    );
  }
  return (
    <section aria-labelledby="h-pedir-acesso">
      <h2 id="h-pedir-acesso">{t('Pedir acesso')}</h2>
      <p>
        {t(
          'Conte quem você é e por que quer usar. A pessoa responsável avalia o pedido; se aprovar, você entra com o e-mail que escrever aqui. Guardamos o pedido só para avaliar.',
        )}
      </p>
      <div className="campo">
        <label htmlFor="pedidoNome">{t('Seu nome')}</label>
        <input id="pedidoNome" autoComplete="name" maxLength={80} value={fields.name} onChange={set('name')} />
      </div>
      <div className="campo">
        <label htmlFor="pedidoEmail">{t('E-mail que você usa para entrar')}</label>
        <input
          id="pedidoEmail"
          type="email"
          autoComplete="email"
          maxLength={254}
          placeholder={t('pessoa@exemplo.com')}
          value={fields.email}
          onChange={set('email')}
        />
      </div>
      <div className="campo">
        <label htmlFor="pedidoMotivo">{t('Motivo, em poucas palavras')}</label>
        <textarea id="pedidoMotivo" rows={3} maxLength={280} value={fields.reason} onChange={set('reason')} />
      </div>
      <div className="armadilha" aria-hidden="true">
        <label htmlFor="pedidoSite">{t('Não preencha este campo')}</label>
        <input id="pedidoSite" tabIndex={-1} autoComplete="off" value={fields.website} onChange={set('website')} />
      </div>
      {error && <Problem>{error}</Problem>}
      <button className="p" disabled={!ready || sending} onClick={send}>
        {sending ? t('Enviando…') : t('Enviar pedido')}
      </button>
    </section>
  );
}

/** Porta do app: explica o que ele faz e o próximo passo, sem jargão e sem revelar como liberar acesso. */
export function LoginPage() {
  const { account, signInNotice } = useStore();
  const notice = signInNotice || (account?.expired && EXPIRED);
  const providers = account?.providers;
  const note = privacyNote(providers);
  return (
    <EntryLayout blips={5}>
      <h1>{t('Entre para ver suas vagas')}</h1>
      <p>
        {t(
          'O JobPulse separa vagas que combinam com você e ajuda a preparar cada candidatura. Você não precisa entender de tecnologia para usar.',
        )}
      </p>
      <p>
        {t(
          'Use a mesma conta no celular e no computador: suas vagas e textos acompanham você. Por enquanto, só entra quem já foi liberado. Se ainda não foi, peça acesso abaixo.',
        )}
      </p>
      {notice && <Problem>{t(notice)}</Problem>}
      {providers ? <Providers providers={providers} /> : <ServerUnreachable />}
      {note && <p className="s">{t(note)}</p>}
      {providers && <AccessRequestForm startOpen={!!notice && notice.includes('não foi liberado')} />}
      <p className="s">
        <a className="btn" href="#guia">
          {t('Ver como funciona: guia rápido')}
        </a>
      </p>
      <CookieNotice />
    </EntryLayout>
  );
}
