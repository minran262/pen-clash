const fs = require('fs');
const s = fs.readFileSync('D:\\pen_programs\\penclash\\_netlog.json', 'utf8');
function ctx(key, before, after, max) {
  const out = [];
  let i = -1;
  while ((i = s.indexOf(key, i + 1)) >= 0 && out.length < (max || 4)) {
    out.push(s.slice(Math.max(0, i - before), i + after));
  }
  return out;
}
console.log('=== proxy_info ===');
ctx('proxy_info', 120, 320, 3).forEach((x) => console.log(x, '\n---'));
console.log('=== SOCKET_CONNECT / address+port ===');
ctx('"address":', 100, 220, 6).forEach((x) => console.log(x, '\n---'));
console.log('=== 127.0.0.1 ===');
ctx('127.0.0.1', 160, 200, 6).forEach((x) => console.log(x, '\n---'));
