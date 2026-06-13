const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const images = path.join(__dirname, 'images');
const map = [
  ['me.jpg', 'profile'],
  ['niva.jpg', 'proj1'],
  ['portfolio.jpg', 'proj2'],
  ['saveur.jpg', 'proj3'],
];

let ok = 0;
for (const [file, slot] of map) {
  const src = path.join(images, file);
  if (!fs.existsSync(src) || fs.statSync(src).size === 0) {
    console.warn(`Skip ${file} — missing or empty`);
    continue;
  }
  execSync(`node encode-image.js "${src}" ${slot}`, { stdio: 'inherit' });
  ok++;
}

if (ok === 0) {
  console.error('\nNo images found in images/ folder.');
  process.exit(1);
}

execSync('node build.js', { stdio: 'inherit' });
console.log('\nAll done. Hard-refresh the browser: Ctrl+Shift+R');
