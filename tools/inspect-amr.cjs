const fs = require('fs');
const path = require('path');
const P = path.join(__dirname, '..', '8001795325325330.0_2_0.amr');
const b = fs.readFileSync(P);
const s = b.toString('latin1');
console.log('size=' + b.length);
const names = s.match(/[A-Za-z0-9_.\-]+\.(?:js\.bin|js|png|json|less)/g) || [];
const uniq = Array.from(new Set(names));
console.log('entries(' + uniq.length + '): ' + uniq.slice(0, 20).join(' '));
const i = s.indexOf('{"appid"');
if (i >= 0) console.log('manifest: ' + s.slice(i, i + 400));
else {
  const j = s.indexOf('appid');
  console.log('manifest near: ' + s.slice(Math.max(0, j - 80), j + 320));
}
