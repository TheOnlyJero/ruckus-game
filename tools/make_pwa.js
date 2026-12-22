// Writes sw-manifest.js: the list of files the service worker saves for offline play, plus a version made from their contents.
// Run from the project folder:  node tools/make_pwa.js   (do it before each push that changes the game, so phones fetch the update)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const TOP = ['index.html', 'style.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.ico'];
const DIRS = ['vendor', 'src', 'assets'];
const files = [...TOP];
const walk = (dir) => { for (const n of fs.readdirSync(path.join(root, dir)).sort()) { const rel = dir + '/' + n, st = fs.statSync(path.join(root, rel)); if (st.isDirectory()) walk(rel); else if (!/\.(md|txt)$/i.test(n)) files.push(rel); } };
DIRS.forEach(walk);
const hash = crypto.createHash('sha1');
for (const f of files) { hash.update(f); hash.update(fs.readFileSync(path.join(root, f))); }
const version = hash.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(root, 'sw-manifest.js'), `// Made by tools/make_pwa.js. Do not edit by hand.\nself.PRECACHE = ${JSON.stringify({ version, files }, null, 1)};\n`);
console.log(`sw-manifest.js: ${files.length} files, version ${version}`);
