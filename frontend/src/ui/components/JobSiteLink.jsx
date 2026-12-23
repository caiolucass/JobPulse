import { t } from '../../application/i18n.js';
import { Icon } from './Icon.jsx';
import { ScreenReaderText } from './basics.jsx';

function openLabel(source) {
  if (source === 'Gupy') return t('Abrir na {source}', { source });
  return source.includes('.') ? t('Abrir em {source}', { source }) : t('Abrir no {source}', { source });
}

/** Leva ao anúncio original, no site em que a vaga foi publicada. */
export const JobSiteLink = ({ job, className }) => (
  <a className={className} href={job.url} target="_blank" rel="noopener noreferrer">
    {openLabel(job.fonte)}
    <Icon name="external" />
    <ScreenReaderText>{t(': {cargo}, em outra janela', { cargo: job.cargo })}</ScreenReaderText>
  </a>
);
