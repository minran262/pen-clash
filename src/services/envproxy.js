// 「让其他小程序走代理」：给 miniapp 宿主注入 http(s)_proxy 环境变量
//
// 原理：宿主 /usr/bin/miniapp 由 /bin/sh /usr/bin/runDictPen 启动（guardian_run 守着），
// 根文件系统是 erofs 只读，所以用 bind mount 把「代理版 runDictPen」盖上去；
// miniapp 及其派生的 Chromium（伪装浏览器类小程序）会继承 http_proxy/https_proxy。
//
// 注意：
// 1) 环境变量只在宿主启动时读一次 ⇒ 开关后必须重启一次 UI（runDictPen + miniapp）。
// 2) runDictPen 正在执行时它的文件是 busy 的，umount 会报 target is busy
//    ⇒ 关闭时必须先 kill runDictPen，再 umount。这些都要在「脱离本进程」的脚本里做，
//    因为 kill miniapp 会把自己（JS 运行在 miniapp 宿主里）一起杀掉。
import { sh, q, readText, writeText } from './shell.js';
import { WRAPPER_TEXT } from './proxyenv.js';
import { ROOT } from './core.js';

export const MARK = ROOT + '/proxy_env.on';
export const WRAPPER = ROOT + '/runDictPen.proxy';
export const TARGET = '/usr/bin/runDictPen';
export const ENV_LOG = ROOT + '/env.log';
export const DEFAULT_PROXY = 'http://127.0.0.1:7890';
const SCRIPT = ROOT + '/restart_ui.sh';
const SCRIPT_LOG = ROOT + '/restart_ui.log';
const RC = ROOT + '/restart_ui.rc';

function tmpPath(tag) {
  return '/tmp/_pe_' + tag + '_' + Date.now() + '.txt';
}

async function readCmd(cmd) {
  const out = tmpPath('o');
  sh('/bin/rm -f ' + q(out));
  // 必须用 { ...; } 把整条命令括起来再重定向，否则 `a && echo 1 || echo 0 > f` 只对最后一段生效
  sh('/bin/sh -c ' + q('{ ' + cmd + ' ; } > ' + out + ' 2>&1'));
  const t = String((await readText(out, 1200)) || '');
  sh('/bin/rm -f ' + q(out));
  return t;
}

export async function ensureWrapper() {
  const w = writeText(WRAPPER, WRAPPER_TEXT);
  if (!w.ok) return { ok: false, message: '写包装脚本失败' };
  sh('/bin/chmod +x ' + q(WRAPPER));
  const chk = await readCmd('/bin/sh -n ' + WRAPPER + ' && echo SYNTAX_OK');
  return { ok: chk.indexOf('SYNTAX_OK') >= 0, message: chk.trim().slice(0, 120) };
}

export async function mounted() {
  const t = await readCmd('/bin/grep ' + TARGET + ' /proc/mounts');
  return t.indexOf(TARGET) >= 0;
}

async function markExists() {
  const t = await readCmd('[ -f ' + MARK + ' ] && echo 1 || echo 0');
  return t.trim() === '1';
}

export async function envActive() {
  const t = await readCmd(
    'P=$(pidof miniapp); if [ -z "$P" ]; then echo NOPID; else /bin/grep -c -i "_proxy=" /proc/$P/environ 2>/dev/null || echo 0; fi'
  );
  const s2 = t.trim();
  if (s2 === 'NOPID') return { pid: 0, hits: 0 };
  const n = parseInt(s2, 10);
  return { pid: 1, hits: isNaN(n) ? 0 : n };
}

export async function state() {
  const hasMark = await markExists();
  const mnt = await mounted();
  const env = await envActive();
  const patched = await browserPatchedCount();
  return { on: hasMark, mounted: mnt, envHits: env.hits, pid: env.pid, patched: patched };
}

// 脱离本进程执行的重启脚本：kill runDictPen → 处理挂载 → 启动应用
function buildScript(appid, delaySec, action, proxyUrl) {
  const d = delaySec || 18;
  const lines = [
    '#!/bin/sh',
    'LOG=' + ENV_LOG,
    'echo "restart begin $(date) action=' + action + '" >> $LOG',
    '/usr/bin/killall runDictPen 2>/dev/null',
    'kill -9 $(pidof miniapp) 2>/dev/null'
  ];
  if (action === 'on') {
    lines.push('i=0; while [ $i -lt 6 ]; do /bin/mountpoint -q ' + TARGET + ' && break; /bin/mount --bind ' + WRAPPER + ' ' + TARGET + ' 2>/dev/null && break; i=$((i+1)); sleep 0.2; done');
    lines.push('echo "mount done: $(/bin/grep -c ' + TARGET + ' /proc/mounts)" >> $LOG');
  } else {
    // 关闭时不 umount：wrapper 是运行时读标记文件的，没有标记就等于原版脚本；
    // 而 umount 在 runDictPen 被 guardian 立刻重启的情况下必然 EBUSY。
    lines.push('/bin/rm -f ' + MARK);
    lines.push('echo "marker removed: $(/bin/grep -c ' + TARGET + ' /proc/mounts) mounts left" >> $LOG');
  }
  lines.push('sleep ' + d);
  lines.push('miniapp_cli start ' + appid + ' >/dev/null 2>&1');
  lines.push('echo done > ' + RC);
  lines.push('echo "restart end $(date)" >> $LOG');
  lines.push('');
  return lines.join('\n');
}

export async function enable(proxyUrl, appid, delaySec) {
  const w = await ensureWrapper();
  if (!w.ok) return w;
  // Chromium 内核（元素周期表）不认 --proxy-server（二进制里没有该开关，实测恒走 DIRECT），
  // 这里仅做一次幂等还原，避免历史版本留下的补丁残留。
  await patchBrowsers(false, null);
  const url = String(proxyUrl || DEFAULT_PROXY).trim() || DEFAULT_PROXY;
  const wt = writeText(MARK, url);
  if (!wt.ok) return { ok: false, message: '写标记失败' };
  writeText(SCRIPT, buildScript(appid, delaySec, 'on', url));
  sh('/bin/chmod +x ' + q(SCRIPT));
  sh('/bin/rm -f ' + q(RC));
  sh('/bin/sh -c ' + q('setsid nohup ' + SCRIPT + ' > ' + SCRIPT_LOG + ' 2>&1 &'));
  return { ok: true, proxy: url };
}

export async function disable(appid, delaySec) {
  await patchBrowsers(false, null);
  writeText(SCRIPT, buildScript(appid, delaySec, 'off', ''));
  sh('/bin/chmod +x ' + q(SCRIPT));
  sh('/bin/rm -f ' + q(RC));
  sh('/bin/sh -c ' + q('setsid nohup ' + SCRIPT + ' > ' + SCRIPT_LOG + ' 2>&1 &'));
  return { ok: true };
}

export async function restartDone() {
  const t = await readText(RC, 200);
  return t !== null;
}

export async function tailEnvLog(n) {
  const out = tmpPath('log');
  sh('/bin/rm -f ' + q(out));
  sh('/bin/sh -c ' + q('/usr/bin/tail -n ' + (n || 20) + ' ' + ENV_LOG + ' 2>/dev/null > ' + out));
  const t = String((await readText(out, 1500)) || '');
  sh('/bin/rm -f ' + q(out));
  return t;
}

export const PATHS = { ROOT: ROOT, MARK: MARK, WRAPPER: WRAPPER, TARGET: TARGET };

// ---------------------------------------------------------------------------
// 浏览器类小程序（如「元素周期表」）走代理
//
// 实测结论：宿主注入的 http_proxy 会被 miniapp 继承，也会被浏览器进程继承（/proc/<pid>/environ
// 里能看到 8 条变量），但 Chromium 内核并不读这些环境变量 —— 必须显式给 --proxy-server。
// 所以这里把 <pkg>/a/assets/browser-runtime/pen_browser 换成一层包装脚本，原文件备份成
// pen_browser.real；关闭时还原。改名是同盘 rename，186MB 也几乎瞬时。
// ---------------------------------------------------------------------------
export const BROWSER_LOG = ROOT + '/browser_patch.log';
const BROWSER_SCRIPT = ROOT + '/browser_patch.sh';

function buildBrowserScript(on, proxyUrl) {
  const url = proxyUrl || DEFAULT_PROXY;
  const lines = [
    '#!/bin/sh',
    'LOG=' + BROWSER_LOG,
    'PROXY=' + url,
    'echo "== $(date) mode=' + (on ? 'on' : 'off') + '" >> $LOG',
    'for RT in $(/usr/bin/find /userdisk /userdata -maxdepth 12 -type d -name browser-runtime 2>/dev/null); do',
    '  B=$RT/pen_browser',
    '  R=$RT/pen_browser.real',
    '  [ -f "$B" ] || [ -f "$R" ] || continue'
  ];
  if (on) {
    lines.push('  if [ ! -f "$R" ]; then mv "$B" "$R" || continue; fi');
    lines.push(
      '  printf \'%s\\n\' \'#!/bin/sh\' \'DIR=$(cd "$(dirname "$0")" && pwd)\' ' +
        "'exec \"$DIR/pen_browser.real\" --proxy-server=" +
        url +
        ' --proxy-bypass-list="127.0.0.1;localhost;::1" "$@"\' > "$B"'
    );
    lines.push('  chmod +x "$B"');
    lines.push('  echo "patched $RT" >> $LOG');
  } else {
    lines.push('  if [ -f "$R" ]; then rm -f "$B"; mv "$R" "$B"; chmod +x "$B"; echo "reverted $RT" >> $LOG; fi');
  }
  lines.push('done');
  lines.push('echo done >> $LOG');
  lines.push('');
  return lines.join('\n');
}

export async function patchBrowsers(on, proxyUrl) {
  const w = writeText(BROWSER_SCRIPT, buildBrowserScript(on, proxyUrl));
  if (!w.ok) return { ok: false, message: '写浏览器脚本失败' };
  sh('/bin/chmod +x ' + q(BROWSER_SCRIPT));
  sh('/bin/rm -f ' + q(BROWSER_LOG));
  sh('/bin/sh ' + BROWSER_SCRIPT);
  const t = await readText(BROWSER_LOG, 4000);
  const log = String(t || '');
  const hit = log.split('\n').filter(function (l) {
    return l.indexOf('patched ') === 0 || l.indexOf('reverted ') === 0;
  });
  return { ok: true, changed: hit.length, log: hit };
}

export async function browserPatchedCount() {
  const out = tmpPath('br');
  sh('/bin/rm -f ' + q(out));
  sh(
    '/bin/sh -c ' +
      q('/usr/bin/find /userdisk /userdata -maxdepth 12 -name pen_browser.real 2>/dev/null > ' + out)
  );
  const t = String((await readText(out, 2000)) || '');
  sh('/bin/rm -f ' + q(out));
  return t
    .split('\n')
    .map(function (x) {
      return x.trim();
    })
    .filter(function (x) {
      return x.charAt(0) === '/';
    }).length;
}
