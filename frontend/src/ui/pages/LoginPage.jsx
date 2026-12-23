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
    <Problem>Não conseguimos falar com o JobPulse agora. Confira a internet e tente de novo.</Problem>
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

/** Quem recebe nome e e-mail é só a conta que tem botão nesta tela. */
const providerNames = (providers) =>
  [providers?.google && 'Google', providers?.linkedin && 'LinkedIn'].filter(Boolean).join(' ou do ');

/** Porta do app: explica o que ele faz e o próximo passo, sem jargão e sem revelar como liberar acesso. */
export function LoginPage() {
  const { account, signInNotice } = useStore();
  const notice = signInNotice || (account?.expired && EXPIRED);
  const providers = account?.providers;
  const names = providerNames(providers);
  return (
    <EntryLayout blips={5}>
      <h1>Entre para ver suas vagas</h1>
      <p>
        O JobPulse separa vagas que combinam com você e ajuda a preparar cada candidatura. Você não precisa entender de
        tecnologia para usar.
      </p>
      <p>
        Use a mesma conta no celular e no computador: suas vagas e textos acompanham você. Por enquanto, só entra quem
        já foi liberado. Se você recebeu um convite e mesmo assim não consegue entrar, fale com quem te convidou e peça
        para liberar o e-mail da conta que você usa para entrar.
      </p>
      {notice && <Problem>{notice}</Problem>}
      {providers ? <Providers providers={providers} /> : <ServerUnreachable />}
      {names && <p className="s">Não pedimos nem guardamos senha. Do {names}, recebemos só seu nome e seu e-mail.</p>}
      <CookieNotice />
    </EntryLayout>
  );
}
