import { t } from '../../application/i18n.js';
import { BrandLogo } from './BrandLogo.jsx';
import { Icon } from './Icon.jsx';

/**
 * Rodapé de todas as telas, na composição da referência (spec 043):
 * preto editorial, chamada gigante, colunas de links e linha social embaixo.
 */
export function Footer() {
  return (
    <footer className="rodape">
      <div className="rodape-chamada">
        <p>
          {t('Sua próxima vaga')} <em>{t('começa aqui')}</em>
        </p>
        <a href="#guia">
          {t('Ver como funciona')}
          <span className="seta-circulo" aria-hidden="true">
            ↗
          </span>
        </a>
      </div>
      <div className="rodape-colunas">
        <div className="rodape-marca">
          <span className="marca">
            <BrandLogo phrase={false} />
          </span>
          <p>{t('Prepara cada candidatura. Quem envia é você.')}</p>
        </div>
        <nav aria-label={t('Rodapé')}>
          <div className="rodape-coluna">
            <h2>{t('Ajuda')}</h2>
            <a href="#guia">{t('Guia rápido')}</a>
            <a href="#instalar">{t('Instalar')}</a>
          </div>
          <div className="rodape-coluna">
            <h2>{t('Projeto')}</h2>
            <a href="https://career-ops.org/pt" target="_blank" rel="noreferrer">
              {t('Feito com o career-ops')}
            </a>
            <a href="https://github.com/caiolucass/JobPulse" target="_blank" rel="noreferrer">
              {t('Código-fonte')}
            </a>
          </div>
          <div className="rodape-coluna">
            <h2>{t('Desenvolvedor')}</h2>
            <a href="https://www.linkedin.com/in/caio-lucas-3886a4140" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href="https://github.com/caiolucass" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </nav>
      </div>
      <div className="rodape-social">
        <span className="rodape-logo">JobPulse</span>
        <p className="rodape-ano">
          JobPulse © {new Date().getFullYear()} {t('Todos os direitos reservados')}
        </p>
        <span className="rodape-redes">
          <a
            href="https://www.linkedin.com/in/caio-lucas-3886a4140"
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
          >
            <Icon name="linkedin" />
          </a>
          <a href="https://github.com/caiolucass/JobPulse" target="_blank" rel="noreferrer" aria-label="GitHub">
            <Icon name="github" />
          </a>
        </span>
      </div>
    </footer>
  );
}
