#!/usr/bin/env node
/* Copies shared/hub-export.js into every generator-N/index.src.html (between the HUB-EXPORT markers, just before
   </body>) and rebuilds each page. Run after editing the shared file:  node shared/sync.js */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const code = fs.readFileSync(path.join(__dirname, 'hub-export.js'), 'utf8').replace(/\r\n/g, '\n');
if (/<\/script/i.test(code)) throw new Error('hub-export.js contains a closing script tag');
const S = '<!-- HUB-EXPORT:START -->', E = '<!-- HUB-EXPORT:END -->';
for (const d of fs.readdirSync(root).filter(n => /^generator-\d+$/.test(n)).sort()) {
  const f = path.join(root, d, 'index.src.html');
  let src = fs.readFileSync(f, 'utf8');
  const crlf = /\r\n/.test(src); src = src.replace(/\r\n/g, '\n');
  const block = S + '\n<script>\n' + code + '</script>\n' + E;
  const a = src.indexOf(S), b = src.indexOf(E);
  if (a >= 0 && b > a) src = src.slice(0, a) + block + src.slice(b + E.length);
  else { const i = src.lastIndexOf('</body>'); if (i < 0) throw new Error(d + ': no </body>'); src = src.slice(0, i) + block + '\n' + src.slice(i); }
  fs.writeFileSync(f, crlf ? src.replace(/\n/g, '\r\n') : src);
  execFileSync(process.execPath, [path.join(root, d, 'build.js')], { stdio: 'inherit' });
}
