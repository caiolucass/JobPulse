import * as m from 'motion/react-m';
import { guarded } from '../../application/feedback.js';
import { t } from '../../application/i18n.js';
import { toggleFavorite } from '../../application/jobs.js';
import { Icon } from './Icon.jsx';

const POP = { type: 'spring', stiffness: 500, damping: 12 };

/**
 * O nome diz a ação (guardar/tirar) e o aria-pressed diz o estado:
 * é ele que acende a estrela amarela (spec 042 — sem o atributo, o
 * destaque visual nunca aparecia).
 */
export const FavoriteButton = ({ job, className = '' }) => {
  const action = job.favorita ? 'Tirar dos favoritos' : 'Guardar nos favoritos';
  return (
    <button
      className={('favorita dica-direita ' + className).trim()}
      data-dica={t(action)}
      aria-pressed={!!job.favorita}
      aria-label={t(action + ': {cargo}', { cargo: job.cargo })}
      onClick={guarded(() => toggleFavorite(job))}
    >
      <m.span key={!!job.favorita} initial={{ scale: job.favorita ? 0.4 : 1 }} animate={{ scale: 1 }} transition={POP}>
        <Icon name="star" />
      </m.span>
    </button>
  );
};
