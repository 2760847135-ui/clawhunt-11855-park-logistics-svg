#!/usr/bin/env node
// ClawHunt #11855 独立浏览器回归脚本（零 npm 依赖，Node 22 全局 WebSocket + CDP）
// 运行：node evidence/browser_check.mjs
// 逐项打印实际读数与 PASS/FAIL；FAIL > 0 时退出码非 0。
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import net from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

const ROOT = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const HTML_URL = pathToFileURL(join(ROOT, 'reference', 'index.html')).href;
const SHOTS = join(ROOT, 'evidence', 'screenshots');
let PASS = 0;
let FAIL = 0;

function check(label, ok, reading) {
  if (ok) PASS++; else FAIL++;
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${label} | ${reading}`);
}

function freePort() {
  return new Promise((res, rej) => {
    const s = net.createServer();
    s.on('error', rej);
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => res(p));
    });
  });
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject, timer } = this.pending.get(msg.id);
        clearTimeout(timer);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      } else if (msg.method) {
        const fns = this.handlers.get(msg.method) || [];
        for (const fn of fns) fn(msg.params);
      }
    });
  }
  on(method, fn) {
    if (!this.handlers.has(method)) this.handlers.set(method, []);
    this.handlers.get(method).push(fn);
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 20000);
      this.pending.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

const port = await freePort();
const userDataDir = mkdtempSync(join(tmpdir(), 'clawhunt11855-'));
let proc = null;
let ws = null;

try {
  console.log('=== ClawHunt #11855 独立浏览器回归 (browser_check.mjs) ===');
  console.log(`EDGE = ${EDGE}`);
  console.log(`URL  = ${HTML_URL}`);
  console.log(`PORT = ${port}, USER_DATA_DIR = ${userDataDir}`);

  proc = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-extensions', '--disable-sync',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, 'about:blank'
  ], { stdio: 'ignore' });

  let wsUrl = null;
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
    await delay(120);
  }
  if (!wsUrl) throw new Error('无法从 /json/list 获取页面 WS 地址');
  console.log(`WS   = ${wsUrl}`);

  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });
  const cdp = new CDP(ws);

  const requests = [];
  const consoleErrors = [];
  cdp.on('Network.requestWillBeSent', (p) => requests.push(p.request.url));
  cdp.on('Runtime.exceptionThrown', (p) => consoleErrors.push(p.exceptionDetails?.text || 'exception'));
  cdp.on('Log.entryAdded', (p) => { if (p.entry?.level === 'error') consoleErrors.push(p.entry.text); });

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: HTML_URL });

  const ev = async (expression) => {
    const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('JS exception: ' + JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const waitFor = async (expression, timeout = 10000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      if (await ev(expression)) return true;
      await delay(80);
    }
    return false;
  };
  const rect = async (selector) => ev(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const r = e.getBoundingClientRect(); return {x:r.left,y:r.top,w:r.width,h:r.height,cx:r.left+r.width/2,cy:r.top+r.height/2}; })()`);
  const clickAt = async (x, y) => {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    await delay(60);
  };
  const key = async (k, code, vk) => {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await delay(60);
  };
  const shot = async (name, beyond = false) => {
    const r = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: beyond });
    const buf = Buffer.from(r.data, 'base64');
    const path = join(SHOTS, name);
    writeFileSync(path, buf);
    const sig = buf.subarray(0, 8).toString('hex');
    const distinct = new Set(buf).size;
    check(`截图 ${name}`, buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) && buf.length > 1000 && distinct > 4,
      `bytes=${buf.length}, header=${sig}, distinctBytes=${distinct}`);
  };

  const loaded = await waitFor("document.readyState === 'complete' && document.querySelectorAll('#routes-layer > path.route').length === 14");
  check('页面加载完成', loaded, `readyState=${await ev('document.readyState')}, title=${await ev('document.title')}`);
  await delay(300);

  // a) 初始态
  const init = await ev(`(() => {
    const r = [...document.querySelectorAll('#routes-layer > path.route')];
    const s = [...document.querySelectorAll('#stations-layer circle.station-core')];
    const am = [...document.querySelectorAll('#motion-layer animateMotion')];
    const mp = [...document.querySelectorAll('#motion-layer mpath')];
    return {
      routes: r.length, stations: s.length,
      animateMotion: am.length, mpath: mp.length,
      dur: [...new Set(am.map(x => x.getAttribute('dur')))],
      activeDots: document.querySelectorAll('.cargo-dot.is-active').length,
      paused: document.getElementById('map').animationsPaused(),
      bodyBg: getComputedStyle(document.body).backgroundColor
    };
  })()`);
  check('a) 初始态 14 路线 / 12 站点 / 14 animateMotion+mpath',
    init.routes === 14 && init.stations === 12 && init.animateMotion === 14 && init.mpath === 14,
    JSON.stringify(init));
  check('a) 动效周期 3.0s 与默认 4 条干线光点',
    JSON.stringify(init.dur) === '["3s"]' && init.activeDots === 4 && init.paused === false,
    `dur=${JSON.stringify(init.dur)}, activeDots=${init.activeDots}, paused=${init.paused}`);
  await shot('desktop-idle.png', true);

  // b) 点击 S01 高亮 → 再点取消
  const s01 = await rect('#S01');
  await clickAt(s01.cx, s01.cy);
  const hl = await ev(`(() => {
    const rs = [...document.querySelectorAll('#routes-layer > path.route')].map(p => ({
      id: p.id, sw: parseFloat(getComputedStyle(p).strokeWidth),
      op: parseFloat(getComputedStyle(p).opacity), hi: p.classList.contains('is-highlight')
    }));
    const ss = [...document.querySelectorAll('#stations-layer > g.station')].map(g => ({
      id: g.getAttribute('data-station'), hi: g.classList.contains('is-highlight')
    }));
    return { routes: rs, stations: ss, status: document.getElementById('status').innerText };
  })()`);
  const adj = ['R01', 'R02', 'R03', 'R10', 'R12'];
  const hlOn = hl.routes.filter((r) => hl.routes.find((x) => x.id === r.id).hi);
  const swOk = hlOn.every((r) => r.sw >= 5);
  const others = hl.routes.filter((r) => !r.hi);
  const dimOk = others.every((r) => r.op <= 0.15);
  check('b) 点击 S01 相邻 5 条线路高亮且 stroke-width>=5',
    hlOn.length === 5 && adj.every((id) => hlOn.some((r) => r.id === id)) && swOk,
    `highlighted=${hlOn.map((r) => `${r.id}:${r.sw}px`).join(',')}`);
  check('b) 其余 9 条线路 opacity<=0.15',
    others.length === 9 && dimOk,
    `others=${others.length}, maxOpacity=${Math.max(...others.map((r) => r.op))}, values=${[...new Set(others.map((r) => r.op))].join(',')}`);
  check('b) 相邻站点高亮集合',
    hl.stations.filter((s) => s.hi).length === 6,
    `highlightedStations=${hl.stations.filter((s) => s.hi).map((s) => s.id).join(',')}`);
  await shot('desktop-highlight.png', true);

  await clickAt(s01.cx, s01.cy);
  const cleared = await ev(`(() => {
    const rs = [...document.querySelectorAll('#routes-layer > path.route')];
    return { hi: document.querySelectorAll('.is-highlight').length,
      minOpacity: Math.min(...rs.map(p => parseFloat(getComputedStyle(p).opacity))),
      status: document.getElementById('status').innerText };
  })()`);
  check('b) 再点 S01 取消高亮',
    cleared.hi === 0 && cleared.minOpacity > 0.15,
    `isHighlight=${cleared.hi}, minRouteOpacity=${cleared.minOpacity}, status=${cleared.status.replace(/\n/g, ' / ')}`);

  // c) tooltip：悬停 + 键盘聚焦
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
  await delay(40);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: s01.cx, y: s01.cy });
  await delay(100);
  const ttHover = await ev(`(() => {
    const t = document.getElementById('tooltip'), c = document.getElementById('S01');
    const tr = t.getBoundingClientRect(), cr = c.getBoundingClientRect();
    const overlap = tr.left < cr.right && tr.right > cr.left && tr.top < cr.bottom && tr.bottom > cr.top;
    return { visible: t.classList.contains('is-visible'), ariaHidden: t.getAttribute('aria-hidden'),
      text: t.innerText.replace(/\\n/g, ' | '), overlap,
      inViewport: tr.left >= 0 && tr.top >= 0 && tr.right <= innerWidth && tr.bottom <= innerHeight,
      tip: {l:tr.left,t:tr.top,r:tr.right,b:tr.bottom}, core: {l:cr.left,t:cr.top,r:cr.right,b:cr.bottom} };
  })()`);
  const items = ['中央枢纽', '枢纽中心', '100 / 100', '5 条', 'R01'];
  check('c) 悬停 S01 tooltip 出现且含 >=4 项信息',
    ttHover.visible && ttHover.ariaHidden === 'false' && items.every((s) => ttHover.text.includes(s)),
    `visible=${ttHover.visible}, ariaHidden=${ttHover.ariaHidden}, text=${ttHover.text}`);
  check('c) tooltip 不遮挡站点本体且不溢出视口',
    !ttHover.overlap && ttHover.inViewport,
    `overlap=${ttHover.overlap}, inViewport=${ttHover.inViewport}, tip=${JSON.stringify(ttHover.tip)}, core=${JSON.stringify(ttHover.core)}`);

  await ev(`document.querySelector('[data-station="S01"]').focus()`);
  await delay(80);
  const ttFocus = await ev(`(() => { const t = document.getElementById('tooltip'); return {visible:t.classList.contains('is-visible'), ariaHidden:t.getAttribute('aria-hidden'), text:t.innerText.replace(/\\n/g,' | ')}; })()`);
  check('c) 键盘聚焦 S01 显示 tooltip 且内容一致',
    ttFocus.visible && ttFocus.ariaHidden === 'false' && ttFocus.text === ttHover.text,
    `visible=${ttFocus.visible}, ariaHidden=${ttFocus.ariaHidden}, sameAsHover=${ttFocus.text === ttHover.text}`);
  await ev(`document.querySelector('[data-station="S01"]').blur()`);
  await delay(60);
  check('c) 失焦后 tooltip 隐藏', await ev(`!document.getElementById('tooltip').classList.contains('is-visible')`),
    `visible=${await ev(`document.getElementById('tooltip').classList.contains('is-visible')`)}`);

  // d) 分类筛选
  const trunkCb = await rect('input[data-route-cat="trunk"]');
  await clickAt(trunkCb.cx, trunkCb.cy);
  const filtered = await ev(`(() => {
    const rs = [...document.querySelectorAll('#routes-layer > path.route')].map(p => ({
      id:p.id, op:parseFloat(getComputedStyle(p).opacity), pe:getComputedStyle(p).pointerEvents
    }));
    const trunk = rs.filter(r => ['R01','R02','R03','R08'].includes(r.id));
    const rest = rs.filter(r => !['R01','R02','R03','R08'].includes(r.id));
    return { checked: document.querySelector('input[data-route-cat="trunk"]').checked,
      trunk, restMaxOpacity: Math.max(...rest.map(r=>r.op)), restPE: [...new Set(rest.map(r=>r.pe))] };
  })()`);
  check('d) 取消 trunk 后 4 条 trunk opacity<=0.15 且 pointer-events=none',
    !filtered.checked && filtered.trunk.length === 4 && filtered.trunk.every((r) => r.op <= 0.15 && r.pe === 'none'),
    `checked=${filtered.checked}, trunk=${filtered.trunk.map((r) => `${r.id}:op=${r.op},pe=${r.pe}`).join(' ; ')}`);
  check('d) 其余 10 条线路不受影响',
    filtered.restMaxOpacity > 0.15 && filtered.restPE.every((p) => p !== 'none'),
    `restMaxOpacity=${filtered.restMaxOpacity}, restPointerEvents=${filtered.restPE.join(',')}`);
  await clickAt(trunkCb.cx, trunkCb.cy);
  const restored = await ev(`(() => {
    const rs = ['R01','R02','R03','R08'].map(id => { const p=document.getElementById(id); return {id, op:parseFloat(getComputedStyle(p).opacity), pe:getComputedStyle(p).pointerEvents}; });
    return { checked: document.querySelector('input[data-route-cat="trunk"]').checked, rs };
  })()`);
  check('d) 恢复 trunk 分类后复原',
    restored.checked && restored.rs.every((r) => r.op > 0.15 && r.pe !== 'none'),
    `checked=${restored.checked}, trunk=${restored.rs.map((r) => `${r.id}:op=${r.op},pe=${r.pe}`).join(' ; ')}`);

  // e) 键盘可达
  const a11y = await ev(`(() => {
    const els = [...document.querySelectorAll('#map [data-station], #map[data-route], #routes-layer > path[data-route]')];
    return { count: els.length,
      missing: els.filter(e => e.getAttribute('tabindex') !== '0' || e.getAttribute('role') !== 'button' || !e.getAttribute('aria-label')).map(e => e.id || e.getAttribute('data-station')) };
  })()`);
  check('e) 26 个站点/线路 tabindex=0 + role=button + aria-label 齐全',
    a11y.count === 26 && a11y.missing.length === 0,
    `count=${a11y.count}, missing=${JSON.stringify(a11y.missing)}`);

  await ev(`document.querySelector('[data-station="S01"]').focus()`);
  await key('Enter', 'Enter', 13);
  const kEnter = await ev(`(() => ({ hi: [...document.querySelectorAll('#routes-layer > path.is-highlight')].map(p=>p.id),
    pressed: document.querySelector('[data-station="S01"]').getAttribute('aria-pressed') }))()`);
  check('e) Enter 触发 S01 高亮',
    kEnter.hi.length === 5 && adj.every((id) => kEnter.hi.includes(id)) && kEnter.pressed === 'true',
    `highlighted=${kEnter.hi.join(',')}, aria-pressed=${kEnter.pressed}`);
  await key('Enter', 'Enter', 13);
  check('e) 再次 Enter 取消 S01 高亮', await ev(`document.querySelectorAll('.is-highlight').length === 0`),
    `isHighlight=${await ev(`document.querySelectorAll('.is-highlight').length`)}`);

  await ev(`document.getElementById('R01').focus()`);
  await key(' ', 'Space', 32);
  const kSpace = await ev(`(() => ({ hi: [...document.querySelectorAll('#routes-layer > path.is-highlight')].map(p=>p.id),
    sw: parseFloat(getComputedStyle(document.getElementById('R01')).strokeWidth),
    pressed: document.getElementById('R01').getAttribute('aria-pressed') }))()`);
  check('e) Space 触发 R01 高亮',
    kSpace.hi.length === 1 && kSpace.hi[0] === 'R01' && kSpace.sw >= 5 && kSpace.pressed === 'true',
    `highlighted=${kSpace.hi.join(',')}, strokeWidth=${kSpace.sw}, aria-pressed=${kSpace.pressed}`);
  await key(' ', 'Space', 32);
  check('e) 再次 Space 取消 R01 高亮', await ev(`document.querySelectorAll('.is-highlight').length === 0`),
    `isHighlight=${await ev(`document.querySelectorAll('.is-highlight').length`)}`);

  // f) 320px 窄屏
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: false });
  await delay(200);
  const mob = await ev(`({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, bodyScrollWidth: document.body.scrollWidth })`);
  check('f) 320px 视口无横向滚动', mob.scrollWidth <= mob.innerWidth, JSON.stringify(mob));
  await shot('mobile-320.png', true);
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  await delay(100);

  // g) prefers-reduced-motion
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await delay(300);
  const rm = await ev(`(() => {
    const svg = document.getElementById('map'), f = document.querySelector('.route-flow');
    const d = document.querySelector('.cargo-dot.is-active');
    return { matches: matchMedia('(prefers-reduced-motion: reduce)').matches,
      paused: svg.animationsPaused(), animationName: getComputedStyle(f).animationName,
      dotOpacity: d ? parseFloat(getComputedStyle(d).opacity) : null,
      pos: d ? d.getBoundingClientRect().toJSON() : null };
  })()`);
  await delay(600);
  const rmPos2 = await ev(`(() => { const d = document.querySelector('.cargo-dot.is-active'); return d ? d.getBoundingClientRect().toJSON() : null; })()`);
  const noMove = rm.pos && rmPos2 && rm.pos.x === rmPos2.x && rm.pos.y === rmPos2.y;
  check('g) reduced-motion 下 svg.animationsPaused()=true 且动效停止',
    rm.matches && rm.paused === true && rm.animationName === 'none' && rm.dotOpacity === 0 && noMove,
    `matches=${rm.matches}, paused=${rm.paused}, animationName=${rm.animationName}, dotOpacity=${rm.dotOpacity}, noMove=${noMove}`);
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });

  // h) 零外部网络请求与控制台错误
  const extraReq = requests.filter((u) => u !== HTML_URL && u !== 'about:blank');
  check('h) 除主文档外零网络请求', extraReq.length === 0, `totalRequests=${requests.length}, extra=${JSON.stringify(extraReq)}`);
  check('h) 控制台零 error / 异常', consoleErrors.length === 0, `errors=${JSON.stringify(consoleErrors)}`);

  console.log(`=== SUMMARY: PASS=${PASS}, FAIL=${FAIL} ===`);
} catch (err) {
  FAIL++;
  console.log(`FAIL | 脚本异常 | ${err.stack || err}`);
  console.log(`=== SUMMARY: PASS=${PASS}, FAIL=${FAIL} ===`);
} finally {
  if (ws) { try { ws.close(); } catch {} }
  if (proc) {
    try { proc.kill('SIGKILL'); } catch {}
    await delay(300);
  }
  try { rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  console.log(`CLEANUP | browser killed, temp dir removed=${userDataDir}`);
}
process.exit(FAIL ? 1 : 0);
