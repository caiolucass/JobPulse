import { useEffect, useRef, useState } from 'react';
import { t } from '../../application/i18n.js';
import { formatCount } from '../formatting.js';
import { BrandLogo } from './BrandLogo.jsx';
import { PulseArt } from './Editorial.jsx';
import { Icon } from './Icon.jsx';
import { ScreenReaderText } from './basics.jsx';

/**
 * Menu da spec 048: botão circular creme no header e overlay azul em
 * tela cheia com itens gigantes numerados. Fechado, não existe no DOM
 * (fora da ordem de Tab); aberto, prende o foco, fecha com Esc e
 * devolve o foco ao botão.
 */
export function MenuOverlay({ items, label = 'Menu principal' }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const button = buttonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const background = [
      ...document.querySelectorAll(
        'main, footer, .nav-principal, .atalhos, .idioma, .pilula-flutuante, .pular, .barra-topo > .marca, .menu-botao, .guia-entrar',
      ),
    ];
    const previouslyInert = background.map((item) => item.inert);
    background.forEach((item) => {
      item.inert = true;
    });
    panelRef.current?.querySelector('a, button')?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = [...panelRef.current.querySelectorAll('a[href], button:not([disabled])')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!panelRef.current.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    addEventListener('keydown', onKey);
    return () => {
      background.forEach((item, index) => {
        item.inert = previouslyInert[index];
      });
      document.body.style.overflow = previousOverflow;
      removeEventListener('keydown', onKey);
      button?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="menu-botao"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('Abrir menu')}
        onClick={() => setOpen(true)}
      >
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </button>
      {open && (
        <div ref={panelRef} className="menu-overlay" role="dialog" aria-modal="true" aria-label={t(label)}>
          <div className="menu-overlay-topo">
            <span className="marca">
              <BrandLogo phrase={false} />
            </span>
            <button type="button" className="menu-fechar" aria-label={t('Fechar menu')} onClick={() => setOpen(false)}>
              <Icon name="close" />
            </button>
          </div>
          <PulseArt blips={5} className="menu-arte" />
          <nav className="menu-overlay-nav" aria-label={t(label)}>
            <ol>
              {items.map((item, index) => (
                <li key={item.id}>
                  <a
                    href={/^#[a-z-]+$/.test(item.href) ? item.href : '#vagas'}
                    aria-current={item.current ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                  >
                    <span className="menu-numero" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="menu-nome">{t(item.name)}</span>
                    {item.badge > 0 && (
                      <b className="menu-badge">
                        {formatCount(item.badge)}
                        <ScreenReaderText>{' ' + t('não lidos')}</ScreenReaderText>
                      </b>
                    )}
                    <span className="menu-seta" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="menu-overlay-rodape">
            <p>{t('Prepara cada candidatura. Quem envia é você.')}</p>
            <p className="menu-overlay-acoes">
              {!items.some((item) => item.id === 'instalar') && (
                <a href="#instalar" onClick={() => setOpen(false)}>
                  {t('Instalar')}
                </a>
              )}
              <a href="https://github.com/caiolucass/JobPulse" target="_blank" rel="noreferrer">
                {t('Código-fonte')}
              </a>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
