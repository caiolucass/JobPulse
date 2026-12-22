// O que a vaga pede, em três grupos, pela mesma regra do jd-skill-gap do career-ops:
// já está nas competências, só aparece no resto do currículo, ou não aparece. Aqui nada é acrescentado ao currículo.
import { createFinder } from '../matching.js';
import catalog from '../technologies.json' with { type: 'json' };
import moreSkills from './moreSkills.json' with { type: 'json' };
import { groupRequirements, sentencesOf, shorten } from './requirements.js';
import { listStatements, readResume } from './resumeStructure.js';

const MAX_EVIDENCE = 180;
const findSkills = createFinder({ ...catalog.technologies, ...moreSkills });

function readSkills({ cv, tecs }) {
  const { intro, sections } = readResume(cv, { keepsRepeated: true });
  const isSkills = ({ kind }) => kind === 'skills';
  const statements = listStatements({ sections: sections.filter((section) => !isSkills(section)) });
  return {
    experience: listStatements({ sections: sections.filter(({ kind }) => kind === 'experience') }),
    listed: findSkills(
      sections
        .filter(isSkills)
        .flatMap(({ lines }) => lines)
        .join('\n'),
    ),
    // Currículo sem partes reconhecidas: vale o texto corrido.
    prose: sections.length ? [...statements, ...intro] : sentencesOf(cv),
    declared: findSkills(tecs),
  };
}

function findSupport(name, { experience, prose, declared }) {
  const evidence = prose.find((text) => findSkills(text).includes(name));
  if (evidence)
    return { name, isFromExperience: experience.includes(evidence), evidence: shorten(evidence.trim(), MAX_EVIDENCE) };
  return declared.includes(name) ? { name, isFromExperience: false, evidence: '' } : null;
}

/**
 * { listed: [nome], supported: [{ name, evidence, isFromExperience }], gaps: [{ name, isOptional }] }
 * Os três vazios querem dizer "não reconheci nada na vaga", e nunca "não falta nada".
 */
export function classifySkills(job, profile) {
  const text = `${job.cargo}\n${job.descricao || ''}`;
  const known = readSkills(profile);
  const result = { listed: [], supported: [], gaps: [] };
  for (const { options, isOptional } of groupRequirements(findSkills(text), sentencesOf(text), findSkills)) {
    const listed = options.filter((name) => known.listed.includes(name));
    const supported = options
      .filter((name) => !listed.includes(name))
      .map((name) => findSupport(name, known))
      .filter(Boolean);
    result.listed.push(...listed);
    result.supported.push(...supported);
    // Numa lista de alternativas, ter uma já atende.
    if (!listed.length && !supported.length) result.gaps.push({ name: options.join(' ou '), isOptional });
  }
  return result;
}
