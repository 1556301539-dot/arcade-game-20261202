// NOVA RING smoke test (Node 22, stdlib only): drives the game in the
// headless shell over CDP and checks it loads, plays, pauses and restarts
// with no page errors and no network request outside localhost.
//
// Usage: node smoke.mjs [port]   (serves game/ itself on that port)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SHELL = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const PORT = Number(process.argv[2] ?? 8902);
const CDP_PORT = 9223;
const ROOT = resolve(fileURLToPath(new URL('./game', import.meta.url)));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail ?? '' });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  try {
    const st = statSync(file);
    if (!st.isFile()) throw new Error('not a file');
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404); res.end();
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const shell = spawn(SHELL, ['--headless', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${CDP_PORT}`, '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let targets;
for (let i = 0; i < 30; i += 1) {
  try {
    const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    targets = await res.json();
    break;
  } catch {
    await sleep(300);
  }
}
if (!targets) { console.log('FAIL  CDP did not come up'); shell.kill(); server.close(); process.exit(1); }
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let nextId = 1;
const pending = new Map();
const errors = [];
const requests = [];
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description ?? ''));
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
  if (msg.method === 'Network.requestWillBeSent') requests.push(msg.params.request.url);
  if (msg.method === 'Network.loadingFailed') errors.push('load failed: ' + msg.params.errorText);
};
function send(method, params) {
  return new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params: params ?? {} }));
  });
}
async function evalJs(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true });
  return res.result?.result?.value;
}
async function key(type, code, keyName) {
  await send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: keyName === ' ' ? 32 : keyName.toUpperCase().charCodeAt(0) });
}

await send('Runtime.enable');
await send('Log.enable');
await send('Network.enable');
await send('Page.enable');
await send('Page.navigate', { url: `http://localhost:${PORT}/` });
await sleep(2500);
check('page loads without exceptions', errors.length === 0, errors.join(' | ') || 'no errors');
check('no network request outside localhost', requests.every((u) => u.startsWith('http://localhost') || u.startsWith('data:')), requests.filter((u) => !u.startsWith('http://localhost')).join(', ') || 'all local');
check('title screen shows', (await evalJs(`window.__nova && window.__nova.screen()`)) === 0, `screen=${await evalJs(`window.__nova && window.__nova.screen()`)}`);
await key('keyDown', 'Space', ' ');
await key('keyUp', 'Space', ' ');
await sleep(500);
check('space starts the game', (await evalJs(`window.__nova.screen()`)) === 1, `screen=${await evalJs(`window.__nova.screen()`)}`);
// hold fire and let it play for a few seconds
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 900, y: 200, button: 'left', clickCount: 1 });
await sleep(4000);
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 900, y: 200, button: 'left', clickCount: 1 });
const score = await evalJs(`window.__nova.score()`);
const wave = await evalJs(`window.__nova.wave()`);
check('game runs and scores', typeof score === 'number' && score >= 0 && wave >= 1, `score=${score} wave=${wave}`);
await key('keyDown', 'KeyP', 'p');
await key('keyUp', 'KeyP', 'p');
await sleep(300);
check('P pauses', (await evalJs(`window.__nova.screen()`)) === 2, `screen=${await evalJs(`window.__nova.screen()`)}`);
await key('keyDown', 'KeyP', 'p');
await key('keyUp', 'KeyP', 'p');
await sleep(300);
check('P resumes', (await evalJs(`window.__nova.screen()`)) === 1, `screen=${await evalJs(`window.__nova.screen()`)}`);
check('still no page errors after play', errors.length === 0, errors.join(' | ') || 'no errors');
// shot mode: __shotReady must become true
await send('Page.navigate', { url: `http://localhost:${PORT}/?shot=play&seed=7` });
let ready = false;
for (let i = 0; i < 30; i += 1) {
  await sleep(300);
  if (await evalJs(`window.__shotReady === true`)) { ready = true; break; }
}
check('shot mode sets __shotReady', ready);
const shotInfo = await evalJs(`window.__shot ? {screen: window.__shot.screen, score: window.__shot.score, wave: window.__shot.wave} : null`);
check('shot mode stages a play scene with score', shotInfo && shotInfo.screen === 1 && shotInfo.score > 0 && shotInfo.wave >= 2, JSON.stringify(shotInfo));

ws.close();
shell.kill();
server.close();
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? `\nSMOKE ${results.length}/${results.length} PASS` : `\nSMOKE ${results.length - failed}/${results.length} PASS, ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
