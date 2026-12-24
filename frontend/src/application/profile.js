// Currículo base e preferências. O que a pessoa digita fica em profileDraft até ela salvar.
import { normalizeProfile } from '../domain/documents.js';
import { formatResume, isSameResumeText, normalizeResumeFormatting } from '../domain/offline/resumeFormat.js';
import { celebrate, showMessage } from './feedback.js';
import { t } from './i18n.js';
import { documentAt } from './runtime.js';
import { getState, setState } from './store.js';

const PLACE = 'profile';
const MAX_FILE_BYTES = 15e6;
const MIN_TEXT = 80;

export const getProfileField = (field) => getState().profileDraft?.[field] ?? getState().profile?.[field] ?? '';

export async function finishTutorial() {
  const { profile } = getState();
  setState({ tutorialReaberto: false });
  if (!profile || profile.tutorialVisto) return;
  const saved = normalizeProfile({ ...profile, tutorialVisto: true });
  setState({ profile: saved });
  try {
    await documentAt('config/perfil').set(saved);
  } catch {
    /* fecha agora; tenta de novo no próximo acesso */
  }
}

export const markProfileUnsaved = () => showMessage(PLACE, t('Alterações não salvas.'));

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
    showMessage(PLACE, t('Salvo.'));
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
  editProfile({ cv: current ? `${current}\n\n---\n\n${imported}` : imported });
  showMessage(
    PLACE,
    current ? t('Texto incluído no fim. Apague o que repetir e salve.') : t('Texto lido. Revise e salve.'),
  );
}
