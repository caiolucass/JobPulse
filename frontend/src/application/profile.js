// Currículo base e preferências. O que a pessoa digita fica em profileDraft até ela salvar.
import { normalizeProfile } from '../domain/documents.js';
import {
  formatResume,
  hasAppendedResumeCopy,
  isSameResumeText,
  normalizeResumeFormatting,
} from '../domain/offline/resumeFormat.js';
import { celebrate, showMessage, showWarning } from './feedback.js';
import { t } from './i18n.js';
import { documentAt } from './runtime.js';
import { getState, setState } from './store.js';

const PLACE = 'profile';
const MAX_FILE_BYTES = 15e6;
const MIN_TEXT = 80;

export const getProfileField = (field) => getState().profileDraft?.[field] ?? getState().profile?.[field] ?? '';

/** Progresso do tutorial obrigatório (spec 039): grava só o passo, parcial. */
export async function saveTutorialProgress(step) {
  const { profile } = getState();
  if (!profile || profile.tutorialPasso >= 4) return;
  const tutorialPasso = Math.max(profile.tutorialPasso || 0, step);
  setState({ profile: normalizeProfile({ ...profile, tutorialPasso }) });
  try {
    await documentAt('config/perfil').update({ tutorialPasso });
  } catch {
    /* retoma do passo anterior no próximo acesso */
  }
}

export async function finishTutorial() {
  const { profile } = getState();
  setState({ tutorialReaberto: false });
  if (!profile || profile.tutorialPasso >= 4) return;
  setState({ profile: normalizeProfile({ ...profile, tutorialVisto: true, tutorialPasso: 4 }) });
  try {
    // Só os campos do tutorial: gravar o perfil inteiro aqui poderia passar por
    // cima de uma edição feita em outro aparelho.
    await documentAt('config/perfil').update({ tutorialVisto: true, tutorialPasso: 4 });
  } catch {
    // Conta antiga sem documento de perfil: update não tem o que atualizar.
    // Cria só com os campos do tutorial, sem inventar o resto do perfil.
    const empty = !profile.cv?.trim() && !profile.alvo?.trim() && !profile.tecs?.trim();
    if (empty)
      await documentAt('config/perfil')
        .set({ tutorialVisto: true, tutorialPasso: 4 })
        .catch(() => {});
    /* fecha agora; tenta de novo no próximo acesso */
  }
}

export const markProfileUnsaved = () => showWarning(PLACE, t('Alterações não salvas.'));

export function editProfile(change) {
  setState((state) => ({ profileDraft: { ...state.profileDraft, ...change } }));
  markProfileUnsaved();
}

export async function saveProfile() {
  const { profile, profileDraft, loaded } = getState();
  // Sem o perfil carregado, salvar gravaria o vazio por cima do que está na conta.
  if (!profile || !loaded.perfil) {
    showMessage(PLACE, t('Espere seu currículo carregar e tente de novo.'));
    return null;
  }
  // Salvar formata: é a versão organizada que fica gravada, volta no campo,
  // vai para o career-ops e alimenta o PDF. Salvar de novo não muda nada.
  const merged = { ...profile, ...profileDraft };
  const saved = normalizeProfile({ ...merged, cv: normalizeResumeFormatting(merged.cv ?? '') });
  try {
    await documentAt('config/perfil').set(saved);
    setState({ profile: saved, profileDraft: null });
    showMessage(
      PLACE,
      hasAppendedResumeCopy(merged.cv ?? '')
        ? t('Salvo. Removi a cópia antiga duplicada; ficou a mais recente.')
        : t('Salvo.'),
    );
    if (saved.cv) celebrate('saved');
    return saved;
  } catch {
    showMessage(PLACE, t('Não consegui salvar. Seu texto continua aqui; tente de novo.'));
    return null;
  }
}

async function readText(file) {
  if (file.size > MAX_FILE_BYTES) return '';
  if (!/\.pdf$/i.test(file.name)) return file.text();
  const { readPdfText } = await import('../infrastructure/pdfReader.js');
  return readPdfText(file);
}

export async function importResumeFile(file) {
  showMessage(PLACE, t('Lendo o arquivo…'));
  const text = await readText(file).catch(() => '');
  if (text.trim().length < MIN_TEXT) {
    return showMessage(PLACE, t('Não consegui ler esse arquivo. Se for escaneado, cole o texto.'));
  }
  const current = formatResume(getProfileField('cv').trim());
  const imported = formatResume(text);
  // Importar o mesmo currículo de novo não cola a segunda cópia no fim da primeira.
  if (current && isSameResumeText(current, imported))
    return showMessage(PLACE, t('Esse texto já é o seu currículo salvo. Mantive uma cópia só.'));
  // Arquivo de currículo substitui o atual: colar no fim duplicava o campo
  // e a cópia antiga continuava valendo na geração.
  editProfile({ cv: imported });
  showMessage(
    PLACE,
    current ? t('Currículo novo lido. Revise e salve para substituir o atual.') : t('Texto lido. Revise e salve.'),
  );
}
