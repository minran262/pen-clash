// 解析 Chromium netlog：代理配置、连接目标、错误
const fs = require('fs');
const p = process.argv[2] || 'D:\\pen_programs\\penclash\\_netlog.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
const types = (d.constants && d.constants.logEventTypes) || {};
const num2name = {};
for (const k of Object.keys(types)) num2name[types[k]] = k;

const counts = {};
const interesting = [];
for (const e of d.events) {
  const t = num2name[e.type] || String(e.type);
  counts[t] = (counts[t] || 0) + 1;
  const s = JSON.stringify(e.params || {});
  if (/proxy|7890|google/i.test(s) || /PROXY_|CONNECT_JOB|SOCKET_CONNECT|URL_REQUEST/.test(t)) {
    interesting.push([t, s.slice(0, 220)]);
  }
}
console.log('== top events ==');
Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, v]) => console.log(v, k));
console.log('== proxy-ish events (first 25) ==');
interesting.slice(0, 25).forEach(([t, s]) => console.log('-', t, s));
console.log('== proxy strings ==');
const raw = fs.readFileSync(p, 'utf8');
for (const pat of ['7890', 'proxy_server', 'PROXY_SERVER', 'http_proxy', 'bypass']) {
  const n = (raw.match(new RegExp(pat, 'g')) || []).length;
  console.log(pat, n);
}
