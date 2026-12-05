// 与 mihomo 的 RESTful API 通信（127.0.0.1:9090）
// 用设备自带 /bin/curl 发请求：支持 PUT/PATCH/DELETE，且不依赖 jsapi http 的能力限制
import { sh, q, readText, writeText } from './shell.js';

export const API = 'http://127.0.0.1:9090';

let seq = 0;
function tmp(name) {
  seq++;
  return '/tmp/pc_' + name + '_' + seq + '.txt';
}

// method: GET/PUT/PATCH/DELETE/POST；body: 对象或 null
export async function req(method, path, body, timeoutSec) {
  const outFile = tmp('res');
  const codeFile = tmp('code');
  sh('/bin/rm -f ' + q(outFile) + ' ' + q(codeFile));

  let dataArg = '';
  if (body !== undefined && body !== null) {
    const bf = tmp('body');
    const w = writeText(bf, JSON.stringify(body));
    if (!w.ok) return { ok: false, status: 0, data: null, message: '写请求体失败' };
    dataArg = " --data @" + q(bf);
  }

  const to = timeoutSec || 6;
  const cmd =
    '/bin/curl -sS --max-time ' +
    to +
    ' -X ' +
    method +
    " -H 'Content-Type: application/json'" +
    dataArg +
    ' -o ' +
    q(outFile) +
    ' -w %{http_code} ' +
    q(API + path) +
    ' > ' +
    q(codeFile) +
    ' 2>/dev/null';

  sh(cmd);

  const codeText = await readText(codeFile, 1500);
  const bodyText = await readText(outFile, 2000);
  sh('/bin/rm -f ' + q(outFile) + ' ' + q(codeFile));

  const status = parseInt(String(codeText || '0').trim(), 10) || 0;
  let data = null;
  const txt = bodyText == null ? '' : String(bodyText).trim();
  if (txt) {
    try {
      data = JSON.parse(txt);
    } catch (e) {
      data = { raw: txt.slice(0, 300) };
    }
  }
  return { ok: status >= 200 && status < 300, status: status, data: data };
}

export function version() {
  return req('GET', '/version');
}

// 代理/分组列表
export function proxies() {
  return req('GET', '/proxies');
}

// 在分组里选节点
export function selectProxy(group, name) {
  return req('PUT', '/proxies/' + encodeURIComponent(group), { name: name });
}

// 单个节点测延迟（毫秒），失败返回 -1
export function delay(name, url, timeoutMs) {
  const u = url || 'http://www.gstatic.com/generate_204';
  const t = timeoutMs || 5000;
  const path =
    '/proxies/' +
    encodeURIComponent(name) +
    '/delay?timeout=' +
    t +
    '&url=' +
    encodeURIComponent(u);
  return req('GET', path, null, Math.ceil(t / 1000) + 3);
}

export function configs() {
  return req('GET', '/configs');
}

// 切换 rule/global/direct
export function setMode(mode) {
  return req('PATCH', '/configs', { mode: mode });
}

// 载入某个配置文件
export function loadConfig(path, force) {
  return req('PUT', '/configs', { path: path, force: force !== false }, 15);
}

export function connections() {
  return req('GET', '/connections');
}

export function closeAllConnections() {
  return req('DELETE', '/connections');
}
