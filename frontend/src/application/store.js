// Estado do app inteiro, num lugar só. As telas leem com useStore(); quem muda são os casos de uso desta pasta.
import { useSyncExternalStore } from 'react';
import { deviceStorage, tabStorage } from '../infrastructure/browserStorage.js';
import { readPreferences } from '../infrastructure/preferences.js';

export const IS_CLAUDE = !!window.claude?.use;
export const wideScreen = matchMedia('(min-width:900px)');

function loadAiConfig() {
  const config = IS_CLAUDE ? { source: 'claude' } : { source: 'offline' };
  try {
    return { ...config, ...JSON.parse(deviceStorage.get('ai') || '{}') };
  } catch {
    return config;
  }
}

let state = {
  page: 'vagas',
  selectedJobId: null,
  tab: 'analysis',
  stageFilter: '',
  search: '',
  order: 'match',
  isWide: wideScreen.matches,

  jobs: [],
  resumes: [],
  applications: {},
  alerts: [],
  notifications: [], // histórico do servidor, na central de Avisos
  profile: null,
  loaded: {},
  loadingText: 'Verificando se você já entrou…',

  running: {}, // tarefa da IA em andamento, por vaga
  aiFallback: null, // código da falha que fez o app escrever sem a IA escolhida
  failures: {}, // última falha, por vaga
  partialResumes: {}, // currículo sendo escrito, por vaga
  busy: {}, // botões ocupados
  messages: {}, // { [lugar]: { text, isError } }
  discoveryDetails: '', // funil da última busca, recolhido em Detalhes da busca
  toast: null,
  celebration: null, // { kind, id }: animação curta do que acabou de acontecer
  question: null,

  profileDraft: null,
  tutorialReaberto: false,
  jobForm: null,

  aiConfig: loadAiConfig(),
  aiKey: IS_CLAUDE ? '' : tabStorage.get('ai-key') || deviceStorage.get('ai-key'),
  account: null, // resposta de /api/me; .expired quando a sessão acabou
  mustSignIn: false,
  // Sem conta lembrada neste aparelho, a abertura confere a entrada antes de mostrar as vagas.
  checkingEntry: !IS_CLAUDE && !deviceStorage.get('account'),
  signInNotice: '',
  signedOut: '', // por que a pessoa acabou de sair: 'conta', 'todos' ou 'apagada'
  signIns: null,
  allowedEmails: null, // lista de acesso, só o dono recebe
  accessRequests: null, // pedidos de acesso esperando, só o dono recebe
  hasDeviceData: false,
  aiModels: { url: '', models: [] }, // modelos que o serviço listou, e de qual endereço vieram
  kitStatus: '',
  kitBlocked: false,
  installation: {},
  push: '', // situação da notificação neste aparelho
  preferences: readPreferences(),
};

const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getState = () => state;
export function setState(change) {
  state = { ...state, ...(typeof change === 'function' ? change(state) : change) };
  listeners.forEach((listener) => listener());
}
export const useStore = () => useSyncExternalStore(subscribe, getState);

/** Muda uma chave dentro de um dos mapas do estado; undefined remove. */
export const setEntry = (map, key, value) =>
  setState((current) => {
    const next = { ...current[map] };
    if (value === undefined) delete next[key];
    else next[key] = value;
    return { [map]: next };
  });
