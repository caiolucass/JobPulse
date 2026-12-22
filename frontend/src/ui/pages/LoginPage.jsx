import { useStore } from '../../application/store.js';
import { CookieNotice } from '../components/CookieNotice.jsx';
import { EntryLayout } from '../components/EntryLayout.jsx';

const EXPIRED = 'Sua sessão acabou. Entre de novo; o que você mudou continua neste aparelho.';
const NOT_CONFIGURED = 'O login ainda não foi configurado no servidor. O passo a passo está no README do projeto.';

const Problem = ({ children }) => (
  <p className="msg ruim" role="alert">
    {children}
  </p>
);

const ServerUnreachable = () => (
  <>
    <Problem>O servidor não respondeu. Confira a internet e tente de novo.</Problem>
    <button className="p" onClick={() => location.reload()}>
      Tentar de novo
    </button>
  </>
);

export function Providers({ providers, action = 'Entrar' }) {
  if (!providers.google && !providers.linkedin) return <Problem>{NOT_CONFIGURED}</Problem>;
  return (
    <>
      {providers.google && (
        <a className="btn p" href="/api/login/google">
          {action} com Google
        </a>
      )}
      {providers.linkedin && (
        <a className="btn" href="/api/login/linkedin">
          {action} com LinkedIn
        </a>
      )}
    </>
  );
}

/** Porta do app. O login é do Google ou do LinkedIn: este app nunca vê nem guarda senha. */
export function LoginPage() {
  const { account, signInNotice } = useStore();
  const notice = signInNotice || (account?.expired && EXPIRED);
  return (
    <EntryLayout blips={5}>
      <h1>Entre para ver suas vagas</h1>
      <p>
        Use a mesma conta no celular e no computador. Só e-mails liberados por quem administra o app conseguem entrar.
      </p>
      {notice && <Problem>{notice}</Problem>}
      {account?.providers ? <Providers providers={account.providers} /> : <ServerUnreachable />}
      <p className="s">
        Não pedimos nem guardamos senha. Do Google ou do LinkedIn, recebemos só seu nome e seu e-mail.
      </p>
      <CookieNotice />
    </EntryLayout>
  );
}
