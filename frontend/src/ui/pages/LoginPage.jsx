import { useStore } from '../../application/store.js';
import { CookieNotice } from '../components/CookieNotice.jsx';
import { Icon } from '../components/Icon.jsx';
import { Radar } from '../components/Radar.jsx';
import { Entrance } from '../components/motion.jsx';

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

function Providers({ providers }) {
  if (!providers.google && !providers.linkedin) return <Problem>{NOT_CONFIGURED}</Problem>;
  return (
    <>
      {providers.google && (
        <a className="btn p" href="/api/login/google">
          Entrar com Google
        </a>
      )}
      {providers.linkedin && (
        <a className="btn" href="/api/login/linkedin">
          Entrar com LinkedIn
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
    <main id="conteudo" className="porta" tabIndex={-1}>
      <div className="porta-arte">
        <p className="marca">
          <Icon name="vagas" />
          JobPulse
        </p>
        <Radar blips={5} />
      </div>
      <Entrance className="porta-cartao">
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
      </Entrance>
    </main>
  );
}
