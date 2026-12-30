import { useEffect, useRef, useState } from 'react';
import {
  confirmPasswordReset,
  loginPersonal,
  registerPersonal,
  requestPasswordReset,
  resendPersonalCode,
  verifyPersonal,
} from '../../application/account.js';
import { describeError } from '../../application/errors.js';
import { t } from '../../application/i18n.js';
import { useStore } from '../../application/store.js';
import { CookieNotice } from '../components/CookieNotice.jsx';
import { EntryLayout } from '../components/EntryLayout.jsx';
import { Icon } from '../components/Icon.jsx';

const EXPIRED = 'Sua sessão acabou. Entre de novo; o que você mudou continua neste aparelho.';
const NOT_CONFIGURED = 'A entrada não está disponível agora. Tente de novo em alguns minutos.';

const Problem = ({ children }) => (
  <p className="msg ruim" role="alert">
    {children}
  </p>
);

const SAVED_OFFLINE = 'Suas vagas continuam guardadas neste aparelho e aparecem quando a conexão voltar.';
const ServerUnreachable = ({ saved }) => (
  <>
    <Problem>{t('Não conseguimos falar com o JobPulse agora. Confira a internet e tente de novo.')}</Problem>
    {saved && <p>{t(SAVED_OFFLINE)}</p>}
    <button className="p" onClick={() => location.reload()}>
      {t('Tentar de novo')}
    </button>
  </>
);

/** Ícone oficial do Google, nas cores da marca, sobre disco branco. */
const GoogleIcon = () => (
  <span className="icone-google" aria-hidden="true">
    <svg viewBox="0 0 48 48" focusable="false">
      <path
        fill="#FFC107"
        d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"
      />
    </svg>
  </span>
);

const GithubIcon = () => (
  <span className="icone-provedor icone-github" aria-hidden="true">
    <Icon name="github" />
  </span>
);

const PersonalIcon = () => (
  <span className="icone-provedor icone-pessoal" aria-hidden="true">
    <svg viewBox="0 0 24 24" focusable="false" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" strokeLinecap="round" />
    </svg>
  </span>
);

const LinkedinIcon = () => (
  <span className="icone-provedor icone-linkedin" aria-hidden="true">
    <Icon name="linkedin" />
  </span>
);

const PROVIDER_ICONS = { google: GoogleIcon, github: GithubIcon, pessoal: PersonalIcon, linkedin: LinkedinIcon };
const PROVIDER_NAMES = { google: 'Google', github: 'GitHub', pessoal: 'E-mail e senha', linkedin: 'LinkedIn' };

/** Botões diretos dos provedores externos (tela de saída usa isto). */
export function Providers({ providers, action = 'Entrar' }) {
  const external = ['google', 'github', 'linkedin'].filter((name) => providers[name]);
  if (!external.length && !providers.personal) return <Problem>{t(NOT_CONFIGURED)}</Problem>;
  return (
    <>
      {external.map((name) => {
        const Icon = PROVIDER_ICONS[name];
        return (
          <a key={name} className={'btn p btn-provedor btn-' + name} href={'/api/login/' + name}>
            <Icon />
            {t('{action} com {provider}', { action: t(action), provider: PROVIDER_NAMES[name] })}
          </a>
        );
      })}
      {providers.personal && (
        <a className="btn btn-provedor" href="/">
          <PersonalIcon />
          {t('Entrar com e-mail e senha')}
        </a>
      )}
    </>
  );
}

/** Conta pessoal: entrar, criar conta, confirmar código e recuperar senha, sem sair do painel. */
function PersonalPanel({ intent }) {
  const [mode, setMode] = useState('login');
  const [fields, setFields] = useState({ name: '', email: '', password: '', code: '', website: '' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const set = (key) => (event) => setFields((current) => ({ ...current, [key]: event.target.value }));
  const formRef = useRef(null);
  const firstMode = useRef(true);
  const suppressFocus = useRef(false);
  useEffect(() => {
    if (firstMode.current) {
      firstMode.current = false;
      return;
    }
    if (suppressFocus.current) {
      suppressFocus.current = false;
      return;
    }
    if (formRef.current?.offsetParent) {
      formRef.current.querySelector('input:not([tabindex="-1"])')?.focus();
    }
  }, [mode]);
  const go = (next) => {
    setMode(next);
    setError('');
    setNotice('');
  };
  // A divisão Entrar/Criar conta manda no formulário pessoal, sem apagar o que foi digitado.
  useEffect(() => {
    suppressFocus.current = true;
    setMode((current) =>
      intent === 'signup' && current === 'login'
        ? 'register'
        : intent === 'login' && current === 'register'
          ? 'login'
          : current,
    );
  }, [intent]);
  const run = async (action, after) => {
    setSending(true);
    setError('');
    try {
      await action();
      after?.();
    } catch (failure) {
      if (failure?.code === 'email_not_verified') {
        setMode('verify');
        setNotice(t('Enviamos um código para o seu e-mail. Digite ele aqui para confirmar.'));
      } else {
        setError(describeError(failure, t('Não conseguimos agora. Tente de novo em alguns minutos.')));
      }
    } finally {
      setSending(false);
    }
  };
  const fieldIcons = { email: 'mail', password: 'key', code: 'code', name: 'user' };
  const field = (id, label, props) => (
    <div className="campo">
      <label htmlFor={id}>{t(label)}</label>
      <span className="campo-caixa">
        <Icon name={fieldIcons[props.name] || 'user'} />
        <input id={id} value={fields[props.name]} onChange={set(props.name)} {...props.input} />
      </span>
    </div>
  );
  const emailField = field('pessoalEmail', 'Seu e-mail', {
    name: 'email',
    input: { type: 'email', autoComplete: 'email', maxLength: 254, placeholder: t('pessoa@exemplo.com') },
  });
  const passwordField = (autoComplete) =>
    field('pessoalSenha', 'Sua senha', {
      name: 'password',
      input: { type: 'password', autoComplete, maxLength: 128 },
    });
  const codeField = field('pessoalCodigo', 'Código de 6 dígitos', {
    name: 'code',
    input: { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6 },
  });
  const honeypot = (
    <div className="armadilha" aria-hidden="true">
      <label htmlFor="pessoalSite">{t('Não preencha este campo')}</label>
      <input id="pessoalSite" tabIndex={-1} autoComplete="off" value={fields.website} onChange={set('website')} />
    </div>
  );
  const submit = (event) => {
    event.preventDefault();
    if (mode === 'login') run(() => loginPersonal({ email: fields.email.trim(), password: fields.password }));
    else if (mode === 'register')
      run(
        () =>
          registerPersonal({
            name: fields.name.trim(),
            email: fields.email.trim(),
            password: fields.password,
            website: fields.website,
          }),
        () => {
          setMode('verify');
          setNotice(t('Enviamos um código para o seu e-mail. Digite ele aqui para confirmar.'));
        },
      );
    else if (mode === 'verify')
      run(() => verifyPersonal({ email: fields.email.trim(), code: fields.code.trim(), password: fields.password }));
    else if (mode === 'forgot')
      run(
        () => requestPasswordReset({ email: fields.email.trim(), website: fields.website }),
        () => {
          setMode('reset');
          setNotice(t('Se esse e-mail tiver conta, o código chega em instantes.'));
        },
      );
    else if (mode === 'reset')
      run(() =>
        confirmPasswordReset({ email: fields.email.trim(), code: fields.code.trim(), password: fields.password }),
      );
  };
  const resend = (purpose) =>
    run(
      () => resendPersonalCode({ email: fields.email.trim(), purpose }),
      () => setNotice(t('Código reenviado. Ele vale por 15 minutos; confira também o spam.')),
    );
  return (
    <form className="entrada-pessoal" ref={formRef} onSubmit={submit}>
      {notice && (
        <p className="msg" role="status">
          {notice}
        </p>
      )}
      {error && <Problem>{error}</Problem>}
      {mode === 'login' && (
        <>
          {emailField}
          {passwordField('current-password')}
          <button type="submit" className="p" disabled={sending || !fields.email.trim() || !fields.password}>
            {sending ? t('Entrando…') : t('Entrar')}
          </button>
          <p className="entrada-links">
            <button type="button" className="btn" onClick={() => go('forgot')}>
              {t('Esqueci minha senha')}
            </button>
            <button type="button" className="btn" onClick={() => go('verify')}>
              {t('Confirmar código do cadastro')}
            </button>
          </p>
        </>
      )}
      {mode === 'register' && (
        <>
          {field('pessoalNome', 'Seu nome', { name: 'name', input: { autoComplete: 'name', maxLength: 80 } })}
          {emailField}
          {passwordField('new-password')}
          <p className="s">{t('Pelo menos 10 caracteres. Enviamos um código para confirmar o e-mail.')}</p>
          {honeypot}
          <button
            type="submit"
            className="p"
            disabled={sending || !fields.name.trim() || !fields.email.trim() || fields.password.length < 10}
          >
            {sending ? t('Criando…') : t('Criar conta')}
          </button>
        </>
      )}
      {mode === 'verify' && (
        <>
          {emailField}
          {codeField}
          {passwordField('current-password')}
          <p className="s">{t('A mesma senha que você criou no cadastro.')}</p>
          <button type="submit" className="p" disabled={sending || fields.code.trim().length !== 6 || !fields.password}>
            {sending ? t('Confirmando…') : t('Confirmar e entrar')}
          </button>
          <p className="s">{t('O código vale por 15 minutos. Não chegou? Confira o spam ou reenvie.')}</p>
          <p className="entrada-links">
            <button type="button" className="btn" disabled={sending} onClick={() => resend('register')}>
              {t('Reenviar código')}
            </button>
            <button type="button" className="btn" onClick={() => go('login')}>
              {t('Voltar')}
            </button>
          </p>
        </>
      )}
      {mode === 'forgot' && (
        <>
          {emailField}
          {honeypot}
          <button type="submit" className="p" disabled={sending || !fields.email.trim()}>
            {sending ? t('Enviando…') : t('Enviar código')}
          </button>
          <p className="entrada-links">
            <button type="button" className="btn" onClick={() => go('login')}>
              {t('Voltar')}
            </button>
          </p>
        </>
      )}
      {mode === 'reset' && (
        <>
          {emailField}
          {codeField}
          {passwordField('new-password')}
          <p className="s">{t('Nova senha com pelo menos 10 caracteres.')}</p>
          <button
            type="submit"
            className="p"
            disabled={sending || fields.code.trim().length !== 6 || fields.password.length < 10}
          >
            {sending ? t('Trocando…') : t('Trocar senha e entrar')}
          </button>
          <p className="s">{t('O código vale por 15 minutos. Não chegou? Confira o spam ou reenvie.')}</p>
          <p className="entrada-links">
            <button type="button" className="btn" disabled={sending} onClick={() => resend('reset')}>
              {t('Reenviar código')}
            </button>
            <button type="button" className="btn" onClick={() => go('login')}>
              {t('Voltar')}
            </button>
          </p>
        </>
      )}
    </form>
  );
}

/** Painel animado de um provedor externo: entrar e criar conta são a mesma porta. */
function ExternalPanel({ name, intent }) {
  const Icon = PROVIDER_ICONS[name];
  return (
    <div className="entrada-externa">
      <span className={'entrada-emblema entrada-emblema-' + name} aria-hidden="true">
        <Icon />
      </span>
      <p>
        {t('Use sua conta do {provider}: recebemos só seu nome e seu e-mail confirmado. Sem senha nova para guardar.', {
          provider: PROVIDER_NAMES[name],
        })}
      </p>
      {intent === 'signup' && <p className="s">{t('Conta nova entra direto, sem esperar liberação.')}</p>}
      <a className={'btn p btn-provedor btn-' + name} href={'/api/login/' + name}>
        <Icon />
        {t(intent === 'signup' ? 'Criar conta com {provider}' : 'Entrar com {provider}', {
          provider: PROVIDER_NAMES[name],
        })}
      </a>
    </div>
  );
}

/** Seletor de opção com uma tela animada para cada caminho de entrada. */
function EntryOptions({ providers }) {
  const options = [
    providers.google && 'google',
    providers.personal && 'pessoal',
    providers.github && 'github',
    providers.linkedin && 'linkedin',
  ].filter(Boolean);
  const [selected, setSelected] = useState(options[0]);
  const [intent, setIntent] = useState('login');
  if (!options.length) return <Problem>{t(NOT_CONFIGURED)}</Problem>;
  const current = options.includes(selected) ? selected : options[0];
  const onIntentKey = (event) => {
    const next =
      event.key === 'ArrowRight' || event.key === 'End'
        ? 'signup'
        : event.key === 'ArrowLeft' || event.key === 'Home'
          ? 'login'
          : null;
    if (next) {
      event.preventDefault();
      setIntent(next);
      document.getElementById('intencao-' + next)?.focus();
    }
  };
  const onTabKey = (event) => {
    const index = options.indexOf(current);
    const next =
      event.key === 'ArrowRight'
        ? options[(index + 1) % options.length]
        : event.key === 'ArrowLeft'
          ? options[(index - 1 + options.length) % options.length]
          : event.key === 'Home'
            ? options[0]
            : event.key === 'End'
              ? options[options.length - 1]
              : null;
    if (next) {
      event.preventDefault();
      setSelected(next);
      document.getElementById('aba-' + next)?.focus();
    }
  };
  return (
    <div className="entrada-opcoes">
      <div className="entrada-divisao" role="radiogroup" aria-label={t('Entrar ou criar conta')}>
        {[
          ['login', 'Entrar'],
          ['signup', 'Criar conta'],
        ].map(([value, label]) => (
          <button
            key={value}
            role="radio"
            id={'intencao-' + value}
            aria-checked={intent === value}
            tabIndex={intent === value ? 0 : -1}
            className={'entrada-intencao' + (intent === value ? ' ativa' : '')}
            onClick={() => setIntent(value)}
            onKeyDown={onIntentKey}
          >
            {t(label)}
          </button>
        ))}
      </div>
      <p className="entrada-intencao-texto">
        {intent === 'signup'
          ? t('Novo por aqui? Crie sua conta e entre direto, sem esperar liberação.')
          : t('Já tem conta? Entre com a mesma conta no celular e no computador.')}
      </p>
      <div className="entrada-abas" role="tablist" aria-label={t('Como você quer entrar')}>
        {options.map((name) => {
          const Icon = PROVIDER_ICONS[name];
          return (
            <button
              key={name}
              role="tab"
              id={'aba-' + name}
              aria-selected={current === name}
              aria-controls={'painel-' + name}
              tabIndex={current === name ? 0 : -1}
              className={'entrada-aba' + (current === name ? ' ativa' : '')}
              onClick={() => setSelected(name)}
              onKeyDown={onTabKey}
            >
              <Icon />
              <span className="entrada-aba-rotulo">{t(PROVIDER_NAMES[name])}</span>
            </button>
          );
        })}
      </div>
      {options.map((name) => (
        <section
          key={name}
          id={'painel-' + name}
          role="tabpanel"
          aria-labelledby={'aba-' + name}
          hidden={current !== name}
          className={'entrada-painel entrada-painel-' + name}
        >
          {name === 'pessoal' ? <PersonalPanel intent={intent} /> : <ExternalPanel name={name} intent={intent} />}
        </section>
      ))}
    </div>
  );
}

/** Porta do app: explica o que ele faz e o próximo passo, sem jargão. Entrada aberta (spec 038). */
export function LoginPage() {
  const { account, signInNotice } = useStore();
  const notice = (signInNotice !== SAVED_OFFLINE && signInNotice) || (account?.expired && EXPIRED);
  const providers = account?.providers;
  return (
    <EntryLayout blips={5} home>
      <h2>{t('Suas vagas começam aqui')}</h2>
      {notice && <Problem>{t(notice)}</Problem>}
      {providers ? (
        <EntryOptions providers={providers} />
      ) : (
        <ServerUnreachable saved={signInNotice === SAVED_OFFLINE} />
      )}
      <CookieNotice />
    </EntryLayout>
  );
}
