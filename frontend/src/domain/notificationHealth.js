// Diagnóstico simples dos avisos: o que pode impedir um aviso de chegar e qual é o próximo passo.
// Funções puras, sem navegador. Textos em pt-BR e EN; a tela usa o idioma do app.

export const VIBRATION_PATTERN = [200, 100, 200];

/** Tipos de aviso que a pessoa liga e desliga, com texto simples em pt-BR e EN. */
export const NOTIFICATION_TYPES = [
  {
    id: 'matchedJobs',
    pt: {
      label: 'Vaga que combina com você',
      hint: 'Quando aparece uma vaga nova que combina com o seu perfil, nos dias úteis.',
    },
    en: {
      label: 'A job that matches you',
      hint: 'When a new job that matches your profile shows up, on weekdays.',
    },
  },
  {
    id: 'resumeReady',
    pt: {
      label: 'Currículo pronto',
      hint: 'Quando um currículo para uma vaga fica pronto para revisar.',
    },
    en: {
      label: 'Resume ready',
      hint: 'When a resume for a job is ready for you to review.',
    },
  },
  {
    id: 'dailySummary',
    pt: {
      label: 'Resumo do dia, mesmo sem novidade',
      hint: 'Um aviso por dia útil no horário escolhido, mesmo quando nenhuma vaga nova combina.',
    },
    en: {
      label: 'Daily summary, even with no news',
      hint: 'One alert per weekday at the time you choose, even when no new job matches.',
    },
  },
];

/** Padrão igual ao de antes, para servidor antigo ou conta nova. */
export const DEFAULT_NOTIFICATION_PREFERENCES = {
  matchedJobs: true,
  resumeReady: false,
  dailySummary: false,
  digestHour: 8,
  timezone: 'America/Sao_Paulo',
};

/**
 * O que pedimos ao aparelho no aviso com o app fechado.
 * Limite da plataforma: aviso silencioso não pode pedir vibração, então som
 * desligado também tira a vibração desse aviso. Com o app aberto, vibra normal.
 * Quem mostra o aviso é o service worker, que repete esta regra por ser um
 * arquivo sozinho, sem imports: mudar aqui pede mudar lá.
 */
export function pushNotificationOptions({ sound = true, vibration = true } = {}) {
  // Silencioso com vibração pedida, mesmo vazia, é recusado: a chave some.
  if (!sound) return { silent: true, renotify: true };
  return { silent: false, vibrate: vibration ? [...VIBRATION_PATTERN] : [], renotify: true };
}

const TEXTS = {
  checking: {
    level: 'info',
    pt: { title: 'Conferindo este aparelho…', next: 'Espere um instante e veja o resultado aqui.' },
    en: { title: 'Checking this device…', next: 'Wait a moment and check the result here.' },
  },
  blocked: {
    level: 'action',
    pt: {
      title: 'As notificações estão bloqueadas neste navegador.',
      next: 'Abra as permissões deste site no navegador, libere as notificações e volte aqui para ligar.',
    },
    en: {
      title: 'Notifications are blocked in this browser.',
      next: 'Open this site’s permissions in the browser, allow notifications, then come back here to turn them on.',
    },
  },
  'needs-install': {
    level: 'action',
    pt: {
      title: 'Neste iPhone ou iPad, o aviso só funciona com o app instalado.',
      next: 'Instale seguindo os passos nesta aba, abra o JobPulse pela Tela de Início e ligue a notificação aqui.',
    },
    en: {
      title: 'On this iPhone or iPad, alerts only work with the app installed.',
      next: 'Install it using the steps on this tab, open JobPulse from the Home Screen, then turn notifications on here.',
    },
  },
  unsupported: {
    level: 'action',
    pt: {
      title: 'Este navegador não recebe notificações.',
      next: 'Use o e-mail aqui embaixo ou abra o JobPulse em outro navegador, como Chrome, Edge ou Safari atualizado.',
    },
    en: {
      title: 'This browser cannot receive notifications.',
      next: 'Use email below, or open JobPulse in another browser, such as an up-to-date Chrome, Edge or Safari.',
    },
  },
  off: {
    level: 'action',
    pt: {
      title: 'A notificação neste aparelho está desligada.',
      next: 'Ligue “Notificação neste aparelho” acima e aceite quando o navegador perguntar.',
    },
    en: {
      title: 'Notifications on this device are off.',
      next: 'Turn on “Notification on this device” above and accept when the browser asks.',
    },
  },
  on: {
    level: 'ok',
    pt: {
      title: 'A notificação neste aparelho está ligada.',
      next: 'Use “Enviar um teste” para conferir se chega agora.',
    },
    en: {
      title: 'Notifications on this device are on.',
      next: 'Use “Send a test” to check that it arrives now.',
    },
  },
  'no-channel': {
    level: 'action',
    pt: {
      title: 'Nenhum aviso sai do app: notificação, e-mail e WhatsApp estão desligados.',
      next: 'Ligue pelo menos um deles acima para saber das vagas sem abrir o app.',
    },
    en: {
      title: 'No alert leaves the app: notifications, email and WhatsApp are all off.',
      next: 'Turn on at least one of them above to hear about jobs without opening the app.',
    },
  },
  'email-off': {
    level: 'info',
    pt: {
      title: 'O e-mail diário está desligado.',
      next: 'Ligue “E-mail” acima se quiser o resumo nos dias úteis também por e-mail.',
    },
    en: {
      title: 'The daily email is off.',
      next: 'Turn on “Email” above if you also want the weekday summary by email.',
    },
  },
  'email-unavailable': {
    level: 'info',
    pt: {
      title: 'O envio de e-mail não está disponível agora.',
      next: 'A notificação neste aparelho e a aba Notificações continuam funcionando.',
    },
    en: {
      title: 'Email sending is not available right now.',
      next: 'Notifications on this device and the Notifications tab keep working.',
    },
  },
  'not-installed': {
    level: 'info',
    pt: {
      title: 'O app ainda não está instalado neste aparelho.',
      next: 'Aqui a notificação funciona sem instalar, mas instalar deixa o ícone na tela inicial e o aviso mais confiável.',
    },
    en: {
      title: 'The app is not installed on this device yet.',
      next: 'Notifications work here without installing, but installing adds the home-screen icon and makes alerts more reliable.',
    },
  },
  'sound-off': {
    level: 'info',
    pt: {
      title: 'O som de aviso está desligado.',
      next: 'Com o app fechado, pedimos silêncio ao aparelho — e, nesse caso, ele também não vibra. Com o app aberto, a vibração continua.',
    },
    en: {
      title: 'The alert sound is off.',
      next: 'With the app closed, we ask the device for silence — and then it does not vibrate either. With the app open, vibration still works.',
    },
  },
  'vibration-off': {
    level: 'info',
    pt: {
      title: 'A vibração de aviso está desligada.',
      next: 'Ligue “Vibrar ao chegar aviso” acima se quiser sentir o aviso no bolso.',
    },
    en: {
      title: 'Alert vibration is off.',
      next: 'Turn on “Vibrate when an alert arrives” above if you want to feel it in your pocket.',
    },
  },
  'device-decides': {
    level: 'info',
    pt: {
      title: 'Com o app fechado, a palavra final do som e da vibração é do aparelho.',
      next: 'Se o teste chegar sem som ou sem vibrar, confira o volume, o modo silencioso, o Não Perturbe e as permissões do JobPulse nos ajustes do aparelho. Alguns aparelhos ignoram o pedido de vibração do site.',
    },
    en: {
      title: 'With the app closed, the device has the final say on sound and vibration.',
      next: 'If the test arrives silent or without vibration, check the volume, silent mode, Do Not Disturb, and JobPulse permissions in the device settings. Some devices ignore the site’s vibration request.',
    },
  },
};

/**
 * Lista, em ordem de importância, o que está valendo e o que falta.
 * push: 'on', 'off', 'blocked', 'needs-install', 'unsupported' ou '' (conferindo).
 * installed: true, false ou null (não sabemos).
 */
export function diagnoseNotifications({
  push = '',
  emailOn = false,
  emailAvailable = true,
  whatsappOn = false,
  soundOn = true,
  vibrationOn = true,
  installed = null,
} = {}) {
  const ids = [TEXTS[push] ? push : 'checking'];
  if (push !== 'on' && !emailOn && !whatsappOn) ids.push('no-channel');
  if (!emailAvailable) ids.push('email-unavailable');
  else if (!emailOn) ids.push('email-off');
  if (push === 'on' && installed === false) ids.push('not-installed');
  if (!soundOn) ids.push('sound-off');
  if (!vibrationOn) ids.push('vibration-off');
  ids.push('device-decides');
  return ids.map((id) => ({ id, ...TEXTS[id] }));
}
