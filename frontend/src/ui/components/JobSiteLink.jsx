import { Icon } from './Icon.jsx';
import { ScreenReaderText } from './basics.jsx';

function describeSite(source) {
  if (source === 'Gupy') return 'na Gupy';
  return source.includes('.') ? 'em ' + source : 'no ' + source;
}

/** Leva ao anúncio original, no site em que a vaga foi publicada. */
export const JobSiteLink = ({ job, className }) => (
  <a className={className} href={job.url} target="_blank" rel="noopener noreferrer">
    Abrir {describeSite(job.fonte)}
    <Icon name="external" />
    <ScreenReaderText>: {job.cargo}, em outra janela</ScreenReaderText>
  </a>
);
