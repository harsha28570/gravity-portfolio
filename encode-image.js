const fs = require('fs');
const path = require('path');

const SLOTS = ['profile', 'proj1', 'proj2', 'proj3'];
const [, , inputPath, slot] = process.argv;

if (!inputPath || !slot || !SLOTS.includes(slot)) {
  console.log(`
Encode an image for your portfolio
==================================
Usage:  node encode-image.js <your-image-file> <slot>

Slots:
  profile  → polaroid photo (you)
  proj1    → NIVA BOUTIQUE screenshot
  proj2    → PORTFOLIO ROOM screenshot
  proj3    → SAVEUR screenshot

Examples:
  node encode-image.js images/me.jpg profile
  node encode-image.js images/niva.png proj1
  node encode-image.js "C:\\Users\\leoha\\Pictures\\screenshot.png" proj2

Then rebuild:  node build.js
`);
  process.exit(1);
}

const abs = path.resolve(inputPath);
if (!fs.existsSync(abs)) {
  console.error('File not found:', abs);
  process.exit(1);
}

const ext = path.extname(abs).toLowerCase();
const mimeByExt = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

const raw = fs.readFileSync(abs);
function sniffMime(buf) {
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50) return 'image/png';
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'image/webp';
  return mimeByExt[ext];
}
const mime = sniffMime(raw);
if (!mime) {
  console.error('Unsupported format. Use JPG, PNG, or WebP.');
  process.exit(1);
}

const assets = path.join(__dirname, 'assets');
const metaPath = path.join(assets, 'img-meta.json');
const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : {};

const encoded = raw.toString('base64');

fs.writeFileSync(path.join(assets, `${slot}.b64`), encoded);
meta[slot] = mime;
fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));

console.log(`Done — assets/${slot}.b64 updated`);
console.log(`  Source:  ${abs}`);
console.log(`  Type:    ${mime}`);
console.log(`  Size:    ${(raw.length / 1024).toFixed(0)} KB`);
console.log('');
console.log('Next step:  node build.js');
console.log('Then refresh http://localhost:3000  (Ctrl+Shift+R)');
