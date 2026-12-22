// O que só existe depois que o app abre: banco, IA do Claude, conectores, downloads e o kit.
import { createCareerOpsKit } from '../infrastructure/careerOpsKit.js';

export const runtime = {
  database: null,
  sample: null,
  mcp: null,
  downloads: null,
  desktop: null,
  kit: createCareerOpsKit({}),
};

export function documentAt(path) {
  if (!runtime.database) throw { code: 'not_loaded' };
  return runtime.database.doc(path);
}
