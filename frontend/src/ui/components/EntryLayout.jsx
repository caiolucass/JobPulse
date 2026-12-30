import { t } from '../../application/i18n.js';
import { Footer } from './Footer.jsx';
import { BrandLogo } from './BrandLogo.jsx';
import { LanguageSelect } from './LanguageSelect.jsx';
import { Marquee, PulseArt } from './Editorial.jsx';
import { MenuOverlay } from './MenuOverlay.jsx';
import { Entrance } from './motion.jsx';

const STEPS = [
  ['Encontre', 'Vagas que combinam com seu perfil, sem lista infinita.'],
  ['Prepare', 'Currículo e respostas prontos para cada vaga.'],
  ['Envie', 'Você revisa e envia. Nada sai sem você.'],
];

/**
 * Entrada editorial da spec 048: hero preto com arte própria de pulso,
 * título gigante misto, marquee, passos numerados, faixa azul e cards
 * contornados. O formulário continua sendo o mesmo, sem preloader.
 */
export const EntryLayout = ({ blips, children, home = false }) => (
  <>
    <header className="barra-topo">
      <p className="marca">
        <BrandLogo />
      </p>
      <p className="barra-tagline" aria-hidden="true">
        {t('Vagas que combinam · você envia')}
      </p>
      <LanguageSelect />
      <MenuOverlay
        items={[
          { id: 'vagas', name: 'Entrar', href: '#vagas' },
          { id: 'guia', name: 'Guia rápido', href: '#guia' },
          { id: 'instalar', name: 'Instalar', href: '#instalar' },
        ]}
      />
    </header>
    <main id="conteudo" className={'porta' + (home ? ' porta-home' : '')} tabIndex={-1}>
      <section className="porta-arte" aria-label={home ? t('Conheça o JobPulse') : undefined}>
        <p className="porta-eyebrow">{t('Radar de vagas')}</p>
        <PulseArt blips={blips} className="porta-pulso" />
        {home ? (
          <h1 className="porta-frase">
            <span className="porta-frase-linha">{t('Pare de se candidatar')}</span>{' '}
            <span className="porta-frase-linha porta-frase-destaque">{t('no escuro.')}</span>{' '}
            <span className="porta-frase-linha">{t('Comece a escolher')}</span>{' '}
            <span className="porta-frase-linha porta-frase-destaque">{t('onde vale entrar.')}</span>
          </h1>
        ) : (
          <p className="porta-frase">
            <span className="porta-frase-linha">{t('Pare de se candidatar')}</span>{' '}
            <span className="porta-frase-linha porta-frase-destaque">{t('no escuro.')}</span>{' '}
            <span className="porta-frase-linha">{t('Comece a escolher')}</span>{' '}
            <span className="porta-frase-linha porta-frase-destaque">{t('onde vale entrar.')}</span>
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
            <p className="porta-acao">
              <a className="btn p" href="#acesso">
                {t('Entrar ou criar conta')}
                <span className="seta-circulo" aria-hidden="true">
                  ↓
                </span>
              </a>
            </p>
            <p className="porta-scroll" aria-hidden="true">
              <span>{t('Role para ver')}</span>
              <b>↓</b>
            </p>
          </>
        )}
      </section>
      <div className="porta-lado" id={home ? 'acesso' : undefined}>
        <Entrance className="porta-cartao">{children}</Entrance>
      </div>
      {home && (
        <>
          <Marquee
            className="porta-marquee"
            items={[
              t('Vagas que combinam'),
              t('match explicado'),
              t('currículo por vaga'),
              t('você revisa'),
              t('você envia'),
            ]}
          />
          <section className="porta-passos-secao" aria-label={t('Como funciona')}>
            <ol className="porta-passos">
              {STEPS.map(([title, text], index) => (
                <li key={title}>
                  <span className="porta-passo-numero" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <strong className="porta-passo-titulo">
                    <span className="porta-passo-trilho">
                      <span>{t(title)}</span>
                      <span aria-hidden="true">{t(title)}</span>
                      <span aria-hidden="true">{t(title)}</span>
                    </span>
                  </strong>
                  <span className="porta-passo-texto">{t(text)}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="porta-numeros" aria-label={t('O JobPulse em números do processo')}>
            <h2>
              {t('Um processo')} <em>{t('claro')}</em>
            </h2>
            <div className="porta-numeros-grade">
              <p>
                <strong>01</strong>
                <span>{t('perfil e currículo base')}</span>
              </p>
              <p>
                <strong>02</strong>
                <span>{t('busca e comparação explicada')}</span>
              </p>
              <p>
                <strong>03</strong>
                <span>{t('revisão antes de enviar')}</span>
              </p>
              <p>
                <strong>100%</strong>
                <span>{t('quem envia é você')}</span>
              </p>
            </div>
          </section>
          <section className="porta-cartoes" aria-label={t('Compromissos do JobPulse')}>
            <article>
              <span className="porta-cartao-numero" aria-hidden="true">
                01
              </span>
              <p className="rotulo">{t('Sem envio automático')}</p>
              <h2>{t('Nada sai sem você')}</h2>
              <p>{t('O JobPulse prepara e para antes de enviar. Quem clica é você.')}</p>
            </article>
            <article>
              <span className="porta-cartao-numero" aria-hidden="true">
                02
              </span>
              <p className="rotulo">{t('Sem inventar fato')}</p>
              <h2>{t('Só o que é seu')}</h2>
              <p>{t('Currículo e respostas saem do seu texto. Lacuna aparece como lacuna.')}</p>
            </article>
            <article>
              <span className="porta-cartao-numero" aria-hidden="true">
                03
              </span>
              <p className="rotulo">{t('Sem jargão')}</p>
              <h2>{t('Feito para usar')}</h2>
              <p>{t('Você não precisa entender de tecnologia para acompanhar cada etapa.')}</p>
            </article>
          </section>
        </>
      )}
    </main>
    <Footer />
  </>
);
