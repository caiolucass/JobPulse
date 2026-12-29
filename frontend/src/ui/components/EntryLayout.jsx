import { t } from '../../application/i18n.js';
import { Footer } from './Footer.jsx';
import { BrandLogo } from './BrandLogo.jsx';
import { LanguageSelect } from './LanguageSelect.jsx';
import { Radar } from './Radar.jsx';
import { Entrance } from './motion.jsx';

/** Telas de fora do app, entrada e saída: barra no topo com marca e idioma, arte de um lado, conteúdo do outro. */
export const EntryLayout = ({ blips, children, home = false }) => (
  <>
    <header className="barra-topo">
      <p className="marca">
        <BrandLogo />
      </p>
      <LanguageSelect />
    </header>
    <main id="conteudo" className={'porta' + (home ? ' porta-home' : '')} tabIndex={-1}>
      <section className="porta-arte" aria-label={home ? t('Conheça o JobPulse') : undefined}>
        <p className="porta-eyebrow">{t('Radar de vagas')}</p>
        <Radar blips={blips} />
        {home ? (
          <h1 className="porta-frase">
            <span className="porta-frase-linha">{t('Pare de se candidatar no escuro.')}</span>{' '}
            <span className="porta-frase-linha">
              {t('Comece a escolher')} <span className="porta-frase-destaque">{t('onde vale entrar.')}</span>
            </span>
          </h1>
        ) : (
          <p className="porta-frase">
            <span className="porta-frase-linha">{t('Pare de se candidatar no escuro.')}</span>{' '}
            <span className="porta-frase-linha">
              {t('Comece a escolher')} <span className="porta-frase-destaque">{t('onde vale entrar.')}</span>
            </span>
          </p>
        )}
        <p className="porta-apoio">{t('Você escolhe a vaga. O JobPulse prepara. Você envia.')}</p>
        {home && (
          <>
            <p className="porta-resumo">
              {t(
                'O JobPulse separa vagas que combinam com você e ajuda a preparar cada candidatura. Você não precisa entender de tecnologia para usar.',
              )}
            </p>
            <ol className="porta-passos">
              <li>
                <strong>{t('Encontre')}</strong>
                <span>{t('Vagas que combinam com seu perfil, sem lista infinita.')}</span>
              </li>
              <li>
                <strong>{t('Prepare')}</strong>
                <span>{t('Currículo e respostas prontos para cada vaga.')}</span>
              </li>
              <li>
                <strong>{t('Envie')}</strong>
                <span>{t('Você revisa e envia. Nada sai sem você.')}</span>
              </li>
            </ol>
            <p className="porta-acao">
              <a className="btn p" href="#acesso">
                {t('Entrar ou criar conta')}
              </a>
            </p>
          </>
        )}
      </section>
      <div className="porta-lado" id={home ? 'acesso' : undefined}>
        <Entrance className="porta-cartao">{children}</Entrance>
      </div>
    </main>
    <Footer />
  </>
);
