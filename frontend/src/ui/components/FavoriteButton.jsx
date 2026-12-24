import * as m from 'motion/react-m';
import { guarded } from '../../application/feedback.js';
import { t } from '../../application/i18n.js';
import { toggleFavorite } from '../../application/jobs.js';
import { Icon } from './Icon.jsx';
import { ScreenReaderText } from './basics.jsx';

const POP = { type: 'spring', stiffness: 500, damping: 12 };

/** O nome não muda; quem diz se está marcada é o aria-pressed. */
export const FavoriteButton = ({ job, className = '' }) => (
  <button
    className={('favorita dica-direita ' + className).trim()}
    data-dica={t('Favorita')}
    aria-pressed={!!job.favorita}
    onClick={guarded(() => toggleFavorite(job))}
  >
    <m.span key={!!job.favorita} initial={{ scale: job.favorita ? 0.4 : 1 }} animate={{ scale: 1 }} transition={POP}>
      <Icon name="star" />
    </m.span>
    <ScreenReaderText>{t('Favorita: {cargo}', { cargo: job.cargo })}</ScreenReaderText>
  </button>
);
