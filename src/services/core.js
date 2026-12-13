// mihomo 核心的启停与状态
import { sh, q, readText, writeText, writeTextAtomic } from './shell.js';
import { version, configs } from './api.js';

// 数据目录：必须放在本 app 专属 data 下（PStore 审核：不要往 /userdisk 根写）
export const APPID = "8001795325325330";
export const ROOT = '/userdisk/secondary/miniapp/data/mini_app/pkg/' + APPID + '/data';
export const LEGACY_ROOT = '/userdisk/penclash';
export const CORE = ROOT + '/core/mihomo';
export const CONF = ROOT + '/config.yaml';
export const LOG = ROOT + '/core.log';
export const PROFILES = ROOT + '/profiles';
// 首次运行：建目录，并把旧版本写在 /userdisk/penclash 的数据搬过来
export async function ensureRoot() {
  sh('/bin/mkdir -p ' + q(ROOT + '/core') + ' ' + q(ROOT + '/profiles') + ' ' + q(ROOT + '/geo'));
  sh('/bin/sh -c ' + q('[ -d ' + LEGACY_ROOT + ' ] && /bin/mv -f ' + LEGACY_ROOT + '/* ' + ROOT + '/ 2>/dev/null; /bin/rm -rf ' + LEGACY_ROOT));
  return ROOT;
}


const MIXED_PORT = 7890;

// 基础配置：只有一个 PROXY 组指向 DIRECT，等订阅覆盖
export const BASE_CONFIG = [
  'mixed-port: ' + MIXED_PORT,
  'socks-port: 7891',
  'allow-lan: false',
  'mode: rule',
  'log-level: info',
  'external-controller: 127.0.0.1:9090',
  'secret: ""',
  'geodata-mode: true',
  'geo-auto-update: false',
  'geox-url:',
  '  geoip: "https://gh-proxy.com/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geoip.dat"',
  '  geosite: "https://gh-proxy.com/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geosite.dat"',
  '  mmdb: "https://gh-proxy.com/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/country.mmdb"',
  'dns:',
  '  enable: true',
  '  listen: 127.0.0.1:1053',
  '  enhanced-mode: redir-host',
  '  nameserver:',
  '    - 223.5.5.5',
  '    - 119.29.29.29',
  'proxies: []',
  'proxy-groups:',
  '  - name: PROXY',
  '    type: select',
  '    proxies:',
  '      - DIRECT',
  'rules:',
  '  - MATCH,PROXY',
  ''
].join('\n');

export function ensureDirs() {
  sh('/bin/mkdir -p ' + q(ROOT + '/core') + ' ' + q(PROFILES));
}

export function hasCore() {
  return false;
}

export async function coreExists() {
  // 不要 readText 二进制（57MB），改用 test -x
  const out = '/tmp/pc_has.txt';
  sh('/bin/rm -f ' + q(out));
  sh('/bin/sh -c ' + q('[ -x ' + CORE + ' ] && echo 1 > ' + out + ' || echo 0 > ' + out));
  const t = await readText(out, 400);
  sh('/bin/rm -f ' + q(out));
  return String(t || '').trim() === '1';
}

// 核心下载地址：笔上直连 github 被拒，走 gh-proxy 镜像（实测 200）
export const CORE_URL =
  'https://gh-proxy.com/https://github.com/MetaCubeX/mihomo/releases/download/v1.19.34/mihomo-linux-arm64-v1.19.34.gz';
export const CORE_GZ = ROOT + '/core/mihomo.gz';
export const DL_RC = ROOT + '/core/.dl_rc';
export const DL_LOG = ROOT + '/core/.dl.log';

// 下载必须在后台跑：execShell 是同步的，20MB 下载会把宿主卡死（实测宿主被拉起重启）
export function startDownloadCore() {
  ensureDirs();
  const inner = [
    '/bin/rm -f ' + CORE_GZ + ' ' + CORE,
    '/bin/curl -L --max-time 1800 --retry 2 --retry-delay 2 -o ' + CORE_GZ + ' ' + CORE_URL,
    'R=$?',
    '[ -s ' + CORE_GZ + ' ] && ( /bin/gzip -d -f ' + CORE_GZ + ' 2>/dev/null || /bin/gzip -dc ' + CORE_GZ + ' > ' + CORE + ' )',
    '[ -s ' + CORE + ' ] && /bin/chmod +x ' + CORE,
    '/bin/echo $R > ' + DL_RC
  ].join('; ');
  sh('/bin/rm -f ' + q(DL_RC));
  return sh('/bin/sh -c ' + q('setsid nohup /bin/sh -c ' + q(inner) + ' > ' + DL_LOG + ' 2>&1 &'));
}

export async function downloadState() {
  const rcT = await readText(DL_RC, 400);
  const has = await coreExists();
  let size = 0;
  const out = '/tmp/pc_dlsz.txt';
  sh('/bin/rm -f ' + q(out));
  sh('/bin/sh -c ' + q('/bin/ls -l ' + CORE_GZ + ' 2>/dev/null | /usr/bin/awk "{print $5}" > ' + out));
  const s = await readText(out, 400);
  sh('/bin/rm -f ' + q(out));
  size = parseInt(String(s || '0').trim(), 10) || 0;
  const done = rcT !== null;
  return { done: done, rc: rcT ? String(rcT).trim() : '', ok: has, size: size };
}

// ---------- GeoIP / GeoSite 数据 ----------
// 订阅里的 GEOIP 规则需要 GeoIP.dat；内核自己去下载时会走当前代理组（可能是死节点）而失败，
// 所以这里先由应用直接直连下载到工作目录，内核启动时就会用本地文件。
export const GEO_FILES = [
  { name: 'GeoIP.dat', url: 'https://gh-proxy.com/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geoip.dat' },
  { name: 'GeoSite.dat', url: 'https://gh-proxy.com/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/geosite.dat' },
  { name: 'country.mmdb', url: 'https://gh-proxy.com/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/country.mmdb' }
];
export const GEO_RC = ROOT + '/geo/.rc';
export const GEO_LOG = ROOT + '/geo/.log';

export async function geoState() {
  const out = '/tmp/pc_geo.txt';
  sh('/bin/rm -f ' + q(out));
  const names = GEO_FILES.map(function (f) {
    return f.name;
  }).join(' ');
  const body =
    'for f in ' + names + '; do [ -s ' + ROOT + '/$f ] || echo $f; done > ' + out;
  sh('/bin/sh -c ' + q(body));
  const t = String((await readText(out, 400)) || '').trim();
  sh('/bin/rm -f ' + q(out));
  const missing = t
    ? t
        .split('\n')
        .map(function (x) {
          return x.trim();
        })
        .filter(Boolean)
    : [];
  return { ok: missing.length === 0, missing: missing, flags: missing.join(',') };
}

export function startGeoDownload() {
  ensureDirs();
  sh('/bin/mkdir -p ' + q(ROOT + '/geo'));
  // 注意：不能把 inner 命令再套一层 sh -c '…'（单引号在 q() 里会互相打架），
  // 改成把脚本落盘再 setsid 执行。
  const lines = GEO_FILES.map(function (f) {
    return '/bin/curl -sSL --connect-timeout 10 --max-time 900 --retry 2 -o ' + q(ROOT + '/' + f.name) + ' ' + q(f.url);
  });
  const script = ['#!/bin/sh'].concat(lines).concat(['/bin/echo 0 > ' + q(GEO_RC)]).join('\n') + '\n';
  const sp = ROOT + '/geo_dl.sh';
  writeTextAtomic(sp, script);
  sh('/bin/chmod 755 ' + q(sp));
  sh('/bin/rm -f ' + q(GEO_RC));
  return sh('/bin/sh -c ' + q('setsid nohup /bin/sh ' + q(sp) + ' > ' + q(GEO_LOG) + ' 2>&1 &'));
}

export async function geoDownloadDone() {
  const rc = await readText(GEO_RC, 200);
  const st = await geoState();
  return { done: rc !== null, ok: st.ok, missing: st.missing };
}

// 下载并解压核心（约 20MB 压缩包 / 57MB 解压后）
// 核心自检：跑 -v 取版本号
export async function coreVersion() {  const out = '/tmp/pc_ver.txt';
  sh('/bin/rm -f ' + q(out));
  sh('/bin/sh -c ' + q(CORE + ' -v > ' + out + ' 2>&1'));
  const t = await readText(out, 1200);
  sh('/bin/rm -f ' + q(out));
  const s = String(t || '');
  const m = s.match(/v\d+\.\d+\.\d+/);
  return m ? m[0] : '';
}

export async function isRunning() {
  const out = '/tmp/pc_pid.txt';
  sh('/bin/rm -f ' + q(out));
  sh('/bin/pidof mihomo > ' + q(out) + ' 2>/dev/null');
  const t = await readText(out, 1200);
  sh('/bin/rm -f ' + q(out));
  const pid = String(t || '').trim();
  return { running: !!pid, pid: pid };
}

export async function status() {
  const r = await isRunning();
  if (!r.running) return { running: false, pid: '', version: '', mode: '' };
  const v = await version();
  let mode = '';
  let port = '';
  // /version 只有 meta+version；mode/port 在 /configs
  try {
    const c = await configs();
    if (c.ok && c.data) {
      mode = c.data.mode || '';
      port = c.data['mixed-port'] || c.data.port || '';
    }
  } catch (e) {}
  return {
    running: true,
    pid: r.pid,
    version: (v.ok && v.data && v.data.version) || '',
    mode: mode,
    port: port
  };
}

// 启动：setsid + nohup，脱离小程序生命周期（小程序被关掉核心仍在跑）
export function start() {
  ensureDirs();
  const inner =
    'cd ' +
    q(ROOT) +
    ' && setsid nohup ' +
    q(CORE) +
    ' -d ' +
    q(ROOT) +
    ' -f ' +
    q(CONF) +
    ' > ' +
    q(LOG) +
    ' 2>&1 &';
  return sh('/bin/sh -c ' + q(inner));
}

export function stop() {
  return sh('/bin/kill -9 $(/bin/pidof mihomo) 2>/dev/null; true');
}

export function restart() {
  stop();
  return start();
}

export async function tailLog(n) {
  const out = '/tmp/pc_tail.txt';
  const lines = n || 80;
  sh('/bin/rm -f ' + q(out));
  sh('/bin/tail -n ' + lines + ' ' + q(LOG) + ' > ' + q(out) + ' 2>/dev/null');
  const t = await readText(out, 2500);
  sh('/bin/rm -f ' + q(out));
  return t == null ? '' : String(t);
}

export async function ensureConfig() {
  ensureDirs();
  const t = await readText(CONF, 800);
  if (t === null) {
    writeTextAtomic(CONF, BASE_CONFIG);
    return true;
  }
  return false;
}
