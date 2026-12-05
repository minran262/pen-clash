// 生成 src/services/proxyenv.js：把 runDictPen 原脚本 + 代理环境变量注入，内嵌成 JS 字符串数组
// 用法：node tools/gen-proxyenv.cjs
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ORIG = path.join(ROOT, '_runDictPen.sh');
const OUT = path.join(ROOT, 'src/services/proxyenv.js');

let lines = fs.readFileSync(ORIG, 'utf8').split(/\r?\n/);

// 去掉原 shebang，第一行统一写我们自己的
if (lines[0].indexOf('#!') === 0) lines = lines.slice(1);

const head = [
  '#!/bin/sh',
  '# runDictPen 的「代理版」：/userdisk/penclash/proxy_env.on 存在时，给 miniapp 及其子进程（Chromium 浏览器）',
  '# 注入 http(s)_proxy 环境变量；文件内容就是代理地址（如 http://127.0.0.1:7890）。',
  'PROXY_MARK=/userdisk/penclash/proxy_env.on',
  'if [ -f "$PROXY_MARK" ]; then',
  '  P=$(cat "$PROXY_MARK" 2>/dev/null)',
  '  if [ -z "$P" ]; then P=http://127.0.0.1:7890; fi',
  '  export http_proxy=$P',
  '  export https_proxy=$P',
  '  export ftp_proxy=$P',
  '  export all_proxy=$P',
  '  export HTTP_PROXY=$P',
  '  export HTTPS_PROXY=$P',
  '  export no_proxy=127.0.0.1,localhost,::1',
  '  export NO_PROXY=$no_proxy',
  'fi',
  ''
];

const all = head.concat(lines);

// 把每一行转成 JS 字符串字面量
const js = all.map(function (l) {
  return "  '" + l.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
});

const out = [
  '// runDictPen 代理版脚本（由 tools/gen-proxyenv.cjs 生成，勿手改）',
  'export const WRAPPER_LINES = [',
  js.join(',\n'),
  '];',
  '',
  'export const WRAPPER_TEXT = WRAPPER_LINES.join(\'\\n\') + \'\\n\';',
  ''
].join('\n');

fs.writeFileSync(OUT, out, 'utf8');
console.log('written ' + OUT + ' (' + all.length + ' lines)');
