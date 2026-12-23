import { t } from '../../../application/i18n.js';

/** Leva o foco junto com a rolagem: quem usa teclado ou leitor de tela chega à mesma seção. */
function goTo(id) {
  const heading = document.getElementById('h-' + id);
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  document.getElementById(id).scrollIntoView({ block: 'start' });
}

export const SectionIndex = ({ sections }) => (
  <nav className="indice" aria-label={t('Seções dos ajustes')}>
    <ul>
      {sections.map(([id, name]) => (
        <li key={id}>
          <button onClick={() => goTo(id)}>{t(name)}</button>
        </li>
      ))}
    </ul>
  </nav>
);
