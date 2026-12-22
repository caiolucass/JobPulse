import { useState } from 'react';

const initialsOf = (company) =>
  company
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || '?';

/** Decorativo: o nome da empresa sempre está escrito ao lado. Sem imagem, ficam as iniciais. */
function Logo({ job }) {
  const [hasFailed, setFailed] = useState(false);
  const showsImage = job.logo && !hasFailed;
  return (
    <span className={'logo' + (showsImage ? ' foto' : '')} aria-hidden="true">
      {showsImage ? (
        <img
          src={job.logo}
          alt=""
          width="44"
          height="44"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        initialsOf(job.empresa)
      )}
    </span>
  );
}
/** Outro endereço de imagem merece outra tentativa. */
export const CompanyLogo = ({ job }) => <Logo key={job.logo} job={job} />;
