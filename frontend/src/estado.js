// Estado do app inteiro, num lugar só. As telas leem com useRadar(); quem muda é acoes.js.
import { useSyncExternalStore } from 'react';

export const NO_CLAUDE = !!window.claude?.use;
export const LARGO = matchMedia('(min-width:900px)');

const guarda = (tipo) => ({ ler(k) { try { return window[tipo].getItem('radar-' + k) || ''; } catch { return ''; } }, por(k, v) { try { v ? window[tipo].setItem('radar-' + k, v) : window[tipo].removeItem('radar-' + k); return true; } catch { return false; } } });
export const local = guarda('localStorage'), sessao = guarda('sessionStorage');

const padraoIA = { fonte: NO_CLAUDE ? 'claude' : 'servico', servico: 'muse' };
let cfgIA = padraoIA; try { cfgIA = { ...padraoIA, ...JSON.parse(local.ler('ia') || '{}') }; } catch { /* usa o padrão */ }
if (NO_CLAUDE && cfgIA.fonte === 'servico') cfgIA.fonte = 'claude';

let S = {
  tela: 'vagas', sel: null, aba: 'analise', filtro: '', busca: '', ordem: 'match', largo: LARGO.matches,
  vagas: [], cvs: [], kits: {}, avisos: [], perfil: null, pronto: {}, estado: 'Carregando suas vagas…',
  ocup: {}, falha: {}, parcial: {}, msg: {}, ocupado: {},
  rascunho: null, form: null, pergunta: null, recado: null,
  cfgIA, chaveIA: NO_CLAUDE ? '' : sessao.ler('chave') || local.ler('chave'), conta: null, levar: false, porta: false, aviso: '', acessos: null,
  kitSt: '', perm: false, inst: {}, texto: local.ler('texto'),
};
const ouvintes = new Set();
export const ler = () => S;
export const por = (x) => { S = { ...S, ...(typeof x === 'function' ? x(S) : x) }; ouvintes.forEach((f) => f()); };
const assinar = (f) => { ouvintes.add(f); return () => ouvintes.delete(f); };
export const useRadar = () => useSyncExternalStore(assinar, ler);
export const msg = (onde, t, ruim = false) => por((s) => ({ msg: { ...s.msg, [onde]: { t, ruim } } }));
