// localStorage e sessionStorage podem não existir (modo anônimo, bloqueio): quem usa não precisa saber.
const PREFIX = 'radar-';

const createStorage = (kind) => ({
  get(key) {
    try {
      return window[kind].getItem(PREFIX + key) || '';
    } catch {
      return '';
    }
  },
  set(key, value) {
    try {
      if (value) window[kind].setItem(PREFIX + key, value);
      else window[kind].removeItem(PREFIX + key);
    } catch {
      // segue sem guardar
    }
  },
});

export const deviceStorage = createStorage('localStorage');
export const tabStorage = createStorage('sessionStorage');
