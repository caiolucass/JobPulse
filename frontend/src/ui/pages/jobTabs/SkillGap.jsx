import { useMemo } from 'react';
import { t } from '../../../application/i18n.js';
import { useStore } from '../../../application/store.js';
import { classifySkills } from '../../../domain/offline/skillGap.js';
import { Heading, Notice } from '../../components/basics.jsx';

const ONLY_DECLARED = 'Está nas suas tecnologias, mas não no texto do currículo. Conte onde você usou.';

const Listed = ({ names }) => (
  <>
    <Heading level={4}>{t('Você já tem')}</Heading>
    <ul className="tags">
      {names.map((name) => (
        <li key={name} className="ok">
          {name}
        </li>
      ))}
    </ul>
  </>
);

const Supported = ({ items }) => (
  <>
    <Heading level={4}>{t('Dá para destacar')}</Heading>
    <p className="s">{t('Você já usou, mas não está nas suas competências.')}</p>
    <ul className="itens">
      {items.map(({ name, evidence }) => (
        <li key={name}>
          <strong>{name}</strong>
          <br />
          <span className="s">{evidence || t(ONLY_DECLARED)}</span>
        </li>
      ))}
    </ul>
  </>
);

const nameOf = ({ name, isOptional }) => name + (isOptional ? t(' (diferencial)') : '');

const Gaps = ({ items }) => (
  <>
    <Heading level={4}>{t('Falta')}</Heading>
    <p className="s">
      {t('Não aparece no seu currículo, e o app nunca inclui sozinho. Se você tem, escreva em Currículo.')}
    </p>
    <ul className="tags">
      {items.map((gap) => (
        <li key={gap.name}>{nameOf(gap)}</li>
      ))}
    </ul>
  </>
);

function useSkills(job) {
  const { profile } = useStore();
  return useMemo(() => (profile?.cv ? classifySkills(job, profile) : null), [job, profile]);
}

/** Aparece sem pedir análise: é só comparação de texto, feita no aparelho. */
export function SkillGap({ job }) {
  const skills = useSkills(job);
  if (!skills) return null;
  const { listed, supported, gaps } = skills;
  const isEmpty = !listed.length && !supported.length && !gaps.length;
  return (
    <section className="pilha habilidades" aria-label={t('O que a vaga pede')}>
      <Heading level={3}>{t('O que a vaga pede')}</Heading>
      {isEmpty && <Notice>{t('Não reconheci habilidades nesta descrição. Leia o anúncio: pode faltar algo.')}</Notice>}
      {listed.length > 0 && <Listed names={listed} />}
      {supported.length > 0 && <Supported items={supported} />}
      {gaps.length > 0 && <Gaps items={gaps} />}
    </section>
  );
}

/** Antes de gerar o currículo, a pessoa sabe o que vai ficar de fora. */
export function GapNotice({ job }) {
  const required = useSkills(job)?.gaps.filter(({ isOptional }) => !isOptional) ?? [];
  if (!required.length) return null;
  return (
    <Notice>
      {t('Fica de fora do currículo, porque não está no seu texto: {names}.', {
        names: required.map(nameOf).join(', '),
      })}
    </Notice>
  );
}
