import { t } from '../../application/i18n.js';
import { Icon } from './Icon.jsx';

/** Rodapé de todas as telas: marca, regra do app e atalhos que não exigem conta. */
export function Footer() {
  return (
    <footer className="rodape">
      <div className="rodape-marca">
        <span className="marca">
          <Icon name="vagas" />
          JobPulse
        </span>
        <p>{t('Prepara cada candidatura. Quem envia é você.')}</p>
      </div>
      <nav aria-label={t('Rodapé')}>
        <a href="#guia">{t('Guia rápido')}</a>
        <a href="https://career-ops.org/pt" target="_blank" rel="noreferrer">
          career-ops
        </a>
        <a href="https://github.com/caiolucass/JobPulse" target="_blank" rel="noreferrer">
          <Icon name="github" />
          GitHub
        </a>
        <a href="https://www.linkedin.com/in/caio-lucas-3886a4140" target="_blank" rel="noreferrer">
          <Icon name="linkedin" />
          LinkedIn
        </a>
      </nav>
      <p className="rodape-ano">© {new Date().getFullYear()} JobPulse</p>
    </footer>
  );
}
