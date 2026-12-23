import { spawn } from 'node:child_process';

/** Comando de notificação de cada sistema. O texto vai como argumento ou variável, nunca dentro do script. */
export function desktopCommand(plataforma, titulo, corpo) {
  if (plataforma === 'darwin') return { cmd: 'osascript', args: ['-e', 'on run argv', '-e', 'display notification (item 2 of argv) with title (item 1 of argv)', '-e', 'end run', '--', titulo, corpo] };
  if (plataforma === 'win32') return {
    cmd: 'powershell.exe',
    args: ['-NoProfile', '-Command', 'Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $n=New-Object System.Windows.Forms.NotifyIcon; $n.Icon=[System.Drawing.SystemIcons]::Information; $n.Visible=$true; $n.ShowBalloonTip(8000,$env:RADAR_T,$env:RADAR_C,"Info"); Start-Sleep 9; $n.Dispose()'],
    env: { RADAR_T: titulo, RADAR_C: corpo },
  };
  return { cmd: 'notify-send', args: ['--app-name=JobPulse', '--', titulo, corpo] };
}

function desktop(titulo, corpo) {
  const c = desktopCommand(process.platform, titulo, corpo);
  return new Promise((ok, falha) => {
    const p = spawn(c.cmd, c.args, { stdio: 'ignore', windowsHide: true, env: { PATH: process.env.PATH, HOME: process.env.HOME, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, ...c.env } });
    p.on('error', falha);
    p.on('close', (n) => (n === 0 ? ok() : falha(new Error(`${c.cmd} saiu com ${n}`))));
  });
}

async function ntfy(cfg, titulo, corpo, url, buscar) {
  // JSON na raiz do servidor aceita acentos no título; cabeçalho HTTP não.
  const r = await buscar(cfg.ntfyServidor, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({ topic: cfg.ntfyTopico, title: titulo, message: corpo, ...(url ? { click: url } : {}) }),
  });
  if (!r.ok) throw new Error(`ntfy respondeu ${r.status}`);
}

/** Tenta todos os canais ligados. Devolve o que chegou e o que falhou; nunca derruba a rodada. */
export async function notify(cfg, { titulo, corpo, url }, { buscar = fetch, mostrar = desktop } = {}) {
  const canais = [];
  if (cfg.desktop) canais.push(['desktop', () => mostrar(titulo, corpo)]);
  if (cfg.ntfyTopico) canais.push(['ntfy', () => ntfy(cfg, titulo, corpo, url, buscar)]);
  const enviados = [], falhas = [];
  for (const [nome, f] of canais) try { await f(); enviados.push(nome); } catch (e) { falhas.push(`${nome}: ${e.message}`); }
  return { enviados, falhas };
}

export function matchNotification(vagas) {
  const [v] = vagas;
  if (vagas.length === 1) return { titulo: 'Possível match', corpo: `${v.cargo} · ${v.empresa} (nota ${v.nota.toFixed(1)})`, url: v.url };
  return { titulo: `${vagas.length} possíveis matches`, corpo: vagas.slice(0, 5).map((x) => `${x.cargo} · ${x.empresa} (${x.nota.toFixed(1)})`).join('\n') };
}
export const resumeNotification = (nome) => ({ titulo: 'Novo currículo gerado', corpo: nome });
