import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diagnoseNotifications, pushNotificationOptions } from '../frontend/src/domain/notificationHealth.js';

const ids = (input) => diagnoseNotifications(input).map((finding) => finding.id);

test('avisos: permissão bloqueada diz o próximo passo e que nenhum canal sai do app', () => {
  assert.deepEqual(ids({ push: 'blocked' }), ['blocked', 'no-channel', 'email-off', 'device-decides']);
});

test('avisos: iPhone sem instalar pede instalar antes de ligar', () => {
  assert.deepEqual(ids({ push: 'needs-install', emailOn: true }), ['needs-install', 'device-decides']);
});

test('avisos: navegador sem notificação aponta o e-mail como caminho', () => {
  const [first] = diagnoseNotifications({ push: 'unsupported', emailOn: true });
  assert.equal(first.id, 'unsupported');
  assert.match(first.pt.next, /e-mail/);
  assert.match(first.en.next, /email/);
});

test('avisos: ligado, sem instalar e sem som aparece no diagnóstico', () => {
  assert.deepEqual(ids({ push: 'on', emailOn: true, installed: false, soundOn: false, vibrationOn: false }), [
    'on',
    'not-installed',
    'sound-off',
    'vibration-off',
    'device-decides',
  ]);
});

test('avisos: e-mail indisponível não é tratado como desligado pela pessoa', () => {
  assert.deepEqual(ids({ push: 'on', emailAvailable: false }), ['on', 'email-unavailable', 'device-decides']);
});

test('avisos: todo diagnóstico tem título e próximo passo em pt-BR e EN', () => {
  for (const push of ['', 'on', 'off', 'blocked', 'needs-install', 'unsupported', 'inventado']) {
    for (const finding of diagnoseNotifications({ push })) {
      assert.ok(finding.pt.title && finding.pt.next, finding.id);
      assert.ok(finding.en.title && finding.en.next, finding.id);
      assert.ok(['ok', 'action', 'info'].includes(finding.level), finding.id);
    }
  }
});

test('avisos: som e vibração pedidos ao aparelho respeitam a escolha', () => {
  assert.deepEqual(pushNotificationOptions(), { silent: false, vibrate: [200, 100, 200], renotify: true });
  assert.deepEqual(pushNotificationOptions({ vibration: false }), { silent: false, vibrate: [], renotify: true });
});

test('avisos: aviso silencioso não pede vibração, limite da plataforma', () => {
  const options = pushNotificationOptions({ sound: false, vibration: true });
  assert.deepEqual(options, { silent: true, renotify: true });
  // A chave nem pode estar presente, mesmo vazia: a plataforma recusa o aviso.
  assert.equal('vibrate' in options, false);
});

test('avisos: tipos têm texto simples em pt-BR e EN e padrão igual ao de antes', async () => {
  const { NOTIFICATION_TYPES, DEFAULT_NOTIFICATION_PREFERENCES } = await import(
    '../frontend/src/domain/notificationHealth.js'
  );
  assert.deepEqual(
    NOTIFICATION_TYPES.map((type) => type.id),
    ['matchedJobs', 'resumeReady', 'dailySummary'],
  );
  for (const type of NOTIFICATION_TYPES) {
    assert.ok(type.pt.label && type.pt.hint, type.id);
    assert.ok(type.en.label && type.en.hint, type.id);
  }
  assert.deepEqual(DEFAULT_NOTIFICATION_PREFERENCES, {
    matchedJobs: true,
    resumeReady: false,
    dailySummary: false,
    digestHour: 8,
    timezone: 'America/Sao_Paulo',
  });
});
