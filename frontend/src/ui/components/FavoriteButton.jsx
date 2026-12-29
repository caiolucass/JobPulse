import * as m from 'motion/react-m';
import { guarded } from '../../application/feedback.js';
import { t } from '../../application/i18n.js';
import { toggleFavorite } from '../../application/jobs.js';
import { Icon } from './Icon.jsx';

const POP = { type: 'spring', stiffness: 500, damping: 12 };

/** O nome diz a ação (guardar/tirar) e muda com o estado; sem aria-pressed, para não dizer duas vezes. */
export const FavoriteButton = ({ job, className = '' }) => {
  const action = job.favorita ? 'Tirar dos favoritos' : 'Guardar nos favoritos';
  return (
    <button
      className={('favorita dica-direita ' + className).trim()}
      data-dica={t(action)}
      title={t(action)}
      aria-label={t(action + ': {cargo}', { cargo: job.cargo })}
      onClick={guarded(() => toggleFavorite(job))}
    >
      <m.span key={!!job.favorita} initial={{ scale: job.favorita ? 0.4 : 1 }} animate={{ scale: 1 }} transition={POP}>
        <Icon name="star" />
      </m.span>
    </button>
  );
};
