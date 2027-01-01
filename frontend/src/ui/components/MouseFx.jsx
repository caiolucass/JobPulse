import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../application/store.js';

/**
 * Cursor complementar da spec 048: ponto rosa que persegue o ponteiro
 * com lerp, expande translúcido sobre interativos e recolhe sobre a
 * ação principal e campos. O cursor nativo nunca some. Só existe com
 * mouse fino; menos movimento, contraste e forced-colors desligam.
 */
export function MouseFx() {
  const { preferences } = useStore();
  const dot = useRef(null);
  const [semPonteiro] = useState(
    () =>
      !matchMedia('(hover: hover) and (pointer: fine)').matches ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      matchMedia('(forced-colors: active)').matches,
  );
  const disabled = preferences.motion === 'menos' || preferences.theme === 'contraste' || semPonteiro;

  useEffect(() => {
    if (disabled) return undefined;
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (matchMedia('(forced-colors: active)').matches) return undefined;

    let targetX = -100;
    let targetY = -100;
    let x = -100;
    let y = -100;
    let frame = 0;
    let running = false;

    const tick = () => {
      x += (targetX - x) * 0.18;
      y += (targetY - y) * 0.18;
      if (dot.current) {
        // Pixel inteiro da tela: em posição quebrada, a borda deixava rastro em algumas placas de vídeo.
        const snap = (value) => Math.round(value * devicePixelRatio) / devicePixelRatio;
        dot.current.style.transform = `translate3d(${snap(x)}px, ${snap(y)}px, 0) translate(-50%, -50%) scale(var(--cursor-escala, 1))`;
      }
      if (Math.abs(targetX - x) > 0.1 || Math.abs(targetY - y) > 0.1) {
        frame = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };
    const wake = () => {
      if (running) return;
      running = true;
      frame = requestAnimationFrame(tick);
    };
    const move = (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (event.target.closest?.('.porta-arte')) {
        const root = document.documentElement;
        root.style.setProperty('--pulso-x', `${(event.clientX / innerWidth - 0.5) * 14}px`);
        root.style.setProperty('--pulso-y', `${(event.clientY / innerHeight - 0.5) * 10}px`);
      }
      const primary = event.target.closest?.('button.p, .btn.p, .entrada-aba.ativa');
      const field = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
      const interactive = event.target.closest?.(
        'a, button, [role="tab"], [role="radio"], label, summary, [tabindex="0"]',
      );
      dot.current?.classList.toggle('cursor-recolhido', !!primary || !!field);
      dot.current?.classList.toggle('cursor-ativo', !!interactive && !primary && !field);
      dot.current?.classList.add('cursor-visivel');
      wake();
    };
    const leave = () => dot.current?.classList.remove('cursor-visivel');
    const down = () => dot.current?.classList.add('cursor-clique');
    const up = () => dot.current?.classList.remove('cursor-clique');

    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', down, { passive: true });
    addEventListener('pointerup', up, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerdown', down);
      removeEventListener('pointerup', up);
      document.documentElement.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(frame);
      document.documentElement.style.removeProperty('--pulso-x');
      document.documentElement.style.removeProperty('--pulso-y');
    };
  }, [disabled]);

  if (disabled) return null;
  return <span ref={dot} className="cursor-ponto" aria-hidden="true" />;
}
