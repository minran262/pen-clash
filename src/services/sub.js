// 订阅管理：下载 → 去掉与端口/控制端冲突的顶层键 → 叠加我们自己的头 → 生成 config.yaml → 让核心热加载
//
// 注意：订阅可能有几百 KB，**不要**把正文读进 JS（readText 有上限且会截断），
// 全部步骤走设备自带 shell 工具（curl / grep / cat）在文件层面完成。
import { sh, q, readText, writeTextAtomic, exists, statSize } from './shell.js';
import { CONF, PROFILES, ROOT, geoState } from './core.js';
import { loadConfig } from './api.js';

const UA = 'clash.meta/1.19.34';

// 这些顶层键由我们统一管，避免订阅里写的端口/控制器覆盖掉本地设置
const MANAGED_RE = '^(port|socks-port|mixed-port|allow-lan|external-controller|secret|bind-address):';

const HEADER = [
  'mixed-port: 7890',
  'socks-port: 7891',
  'allow-lan: false',
  'external-controller: 127.0.0.1:9090',
  'secret: ""',
  'geodata-mode: true',
  'geo-auto-update: false',
  'geox-url:',
  '  geoip: "https://gh-proxy.com/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geoip.dat"',
  '  geosite: "https://gh-proxy.com/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geosite.dat"',
  '  mmdb: "https://gh-proxy.com/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/country.mmdb"',
  ''
].join('\n');

export function safeName(name) {
  return String(name || 'sub')
    .replace(/[^0-9A-Za-z_\-.]/g, '_')
    .slice(0, 40);
}

// 下载订阅到指定文件，返回 HTTP 状态码
export async function downloadTo(url, out) {
  const codeFile = PROFILES + '/.code.txt';
  sh('/bin/rm -f ' + q(out) + ' ' + q(codeFile));
  sh(
    '/bin/curl -sSL --connect-timeout 10 --max-time 180 -A ' +
      q(UA) +
      ' -o ' +
      q(out) +
      ' -w %{http_code} ' +
      q(url) +
      ' > ' +
      q(codeFile) +
      ' 2>/dev/null'
  );
  const t = await readText(codeFile, 400);
  sh('/bin/rm -f ' + q(codeFile));
  return parseInt(String(t || '0').trim(), 10) || 0;
}

// 文件里有没有 proxies/proxy-groups（走 grep，不读正文）
export async function looksLikeClash(file) {
  const out = PROFILES + '/.chk.txt';
  sh('/bin/rm -f ' + q(out));
  sh('/bin/sh -c ' + q('/bin/grep -c -E "proxies:|proxy-groups:" ' + file + ' > ' + out + ' 2>/dev/null'));
  const t = await readText(out, 300);
  sh('/bin/rm -f ' + q(out));
  return (parseInt(String(t || '0').trim(), 10) || 0) > 0;
}

// 把某个 yaml 文件启用成当前配置：过滤顶层键 → 拼头 → 写 config.yaml → PUT /configs
export async function activateFile(rawPath, name) {
  const headerPath = PROFILES + '/.header.yaml';
  const bodyPath = PROFILES + '/.body.yaml';
  writeTextAtomic(headerPath, HEADER);

  // 去掉订阅里的受管顶层键
  const rGrep = sh('/bin/grep -v -E ' + q(MANAGED_RE) + ' ' + q(rawPath) + ' > ' + q(bodyPath) + ' 2>/dev/null');
  // 拼成最终配置
  const rCat = sh('/bin/cat ' + q(headerPath) + ' ' + q(bodyPath) + ' > ' + q(CONF));
  const szBody = await statSize(bodyPath);
  const szConf = await statSize(CONF);
  console.warn('PC act grep ok=' + (rGrep && rGrep.ok) + ' cat ok=' + (rCat && rCat.ok) + ' body=' + szBody + ' conf=' + szConf);
  sh('/bin/rm -f ' + q(headerPath) + ' ' + q(bodyPath));

  if (!(await looksLikeClash(CONF))) {
    return { ok: false, status: 0, message: '配置里没有 proxies（body=' + szBody + ' conf=' + szConf + '）' };
  }

  // GEOIP 规则需要本地 GeoIP.dat：内核自己去下载会走当前代理组（可能是死节点）而失败，
  // 所以这里先检查，缺数据就交给页面去「直连下载 geo 数据」再重试。
  const geo = await geoState();
  if (!geo.ok) {
    return { ok: false, status: 0, needGeo: true, missing: geo.missing, message: '缺少 GeoIP 数据（' + geo.missing.join('/') + '）' };
  }

  const r = await loadConfig(CONF, true);
  const msg = (r.data && (r.data.message || r.data.raw)) || '';
  return {
    ok: r.ok,
    status: r.status,
    path: rawPath,
    name: safeName(name),
    geoHint: /GeoIP|GeoSite|mmdb|geoip\.dat/i.test(msg),
    message: r.ok ? '' : '核心拒绝该配置（HTTP ' + r.status + '）' + (msg ? '：' + String(msg).slice(0, 90) : '')
  };
}

// 下载订阅并保存到 profiles/<name>.yaml（不自动启用）
export async function fetchProfile(url, name) {
  const file = PROFILES + '/' + safeName(name) + '.yaml';
  const status = await downloadTo(url, file);
  if (status !== 200) return { ok: false, status: status, message: '下载失败（HTTP ' + status + '）' };
  if (!(await looksLikeClash(file))) return { ok: false, status: status, message: '内容不像 Clash 订阅' };
  return { ok: true, status: status, path: file };
}

// 下载 + 启用（「添加订阅」按钮）
export async function refresh(url, name) {
  const f = await fetchProfile(url, name);
  if (!f.ok) return f;
  const a = await activateFile(f.path, name);
  return { ok: a.ok, status: a.status, path: f.path, name: safeName(name), message: a.message };
}

export function removeProfile(name) {
  return sh('/bin/rm -f ' + q(PROFILES + '/' + name));
}

export async function listProfiles() {
  const out = PROFILES + '/.ls.txt';
  sh('/bin/rm -f ' + q(out));
  sh('/bin/ls -1 ' + q(PROFILES) + ' > ' + q(out) + ' 2>/dev/null');
  const t = String((await readText(out, 2000)) || '');
  sh('/bin/rm -f ' + q(out));
  return t
    .split('\n')
    .map(function (x) {
      return x.trim();
    })
    .filter(function (x) {
      if (!x.length) return false;
      if (x.charAt(0) === '.') return false;
      if (x.indexOf('.txt') >= 0) return false;
      return /\.ya?ml$/.test(x) || /\.conf$/.test(x);
    });
}

export const APP_ROOT = ROOT;

// 从设备上的文件夹导入配置（用户把 .yaml/.yml/.conf 放到 /userdisk/Favorite 下）
export const LOCAL_DIR = '/userdisk/Favorite';

export async function scanLocal() {
  const out = PROFILES + '/.scan.txt';
  sh('/bin/rm -f ' + q(out));
  const dirs = [LOCAL_DIR, LOCAL_DIR + '/penclash', '/userdisk/Favorite/bili'];
  const pats = ['*.yaml', '*.yml', '*.conf'];
  for (let i = 0; i < dirs.length; i++) {
    for (let k = 0; k < pats.length; k++) {
      sh('/usr/bin/find ' + q(dirs[i]) + ' -maxdepth 2 -type f -name ' + q(pats[k]) + ' >> ' + q(out) + ' 2>/dev/null');
    }
  }
  const t = String((await readText(out, 4000)) || '');
  sh('/bin/rm -f ' + q(out));
  return t
    .split('\n')
    .map(function (x) {
      return x.trim();
    })
    .filter(function (x) {
      return x.length > 0 && x.charAt(0) === '/';
    });
}

// 只把本地文件复制进 profiles（同名自动加序号），不启用；返回 { ok, name }
export async function importLocalCopy(file) {
  const base = String(file).split('/').pop().replace(/\.[^.]+$/, '');
  let name = base + '.yaml';
  let n = 1;
  while (await exists(PROFILES + '/' + name)) {
    n += 1;
    name = base + '-' + n + '.yaml';
  }
  const dest = PROFILES + '/' + name;
  const out = PROFILES + '/.cp.txt';
  sh('/bin/rm -f ' + q(out));
  sh('/bin/sh -c ' + q('/bin/cp -f ' + q(file) + ' ' + q(dest) + ' > ' + out + ' 2>&1; echo $? >> ' + out));
  const t = String((await readText(out, 400)) || '');
  sh('/bin/rm -f ' + q(out));
  const rc = (t.trim().split(/\n/).pop() || '').trim();
  if (rc !== '0') return { ok: false, message: '复制失败 rc=' + rc };
  return { ok: true, name: name, path: dest };
}

export async function importLocal(file) {
  const c = await importLocalCopy(file);
  if (!c.ok) return c;
  const r = await activateFile(c.path, c.name);
  r.name = c.name;
  return r;
}
