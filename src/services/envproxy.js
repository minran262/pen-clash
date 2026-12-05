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

export const MARK = '/userdisk/penclash/proxy_env.on';
export const WRAPPER = '/userdisk/penclash/runDictPen.proxy';
export const TARGET = '/usr/bin/runDictPen';
export const ENV_LOG = '/userdisk/penclash/env.log';
export const DEFAULT_PROXY = 'http://127.0.0.1:7890';
const SCRIPT = '/userdisk/penclash/restart_ui.sh';
const SCRIPT_LOG = '/userdisk/penclash/restart_ui.log';
const RC = '/userdisk/penclash/restart_ui.rc';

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
  return { on: hasMark, mounted: mnt, envHits: env.hits, pid: env.pid };
}

// 脱离本进程执行的重启脚本：kill runDictPen → 处理挂载 → 启动应用
function buildScript(appid, delaySec, action, proxyUrl) {
  const d = delaySec || 18;
  const lines = [
    '#!/bin/sh',
    'LOG=/userdisk/penclash/env.log',
    'echo "restart begin $(date) action=' + action + '" >> $LOG',
    '/usr/bin/killall runDictPen 2>/dev/null',
    'kill -9 $(pidof miniapp) 2>/dev/null',
    'sleep 1'
  ];
  if (action === 'on') {
    lines.push('/bin/mountpoint -q ' + TARGET + ' || /bin/mount --bind ' + WRAPPER + ' ' + TARGET);
    lines.push('echo "mount done: $(/bin/grep -c ' + TARGET + ' /proc/mounts)" >> $LOG');
  } else {
    lines.push('/bin/umount ' + TARGET + ' 2>/dev/null || /bin/umount -l ' + TARGET + ' 2>/dev/null');
    lines.push('/bin/rm -f ' + MARK);
    lines.push('echo "umount done: $(/bin/grep -c ' + TARGET + ' /proc/mounts)" >> $LOG');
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
