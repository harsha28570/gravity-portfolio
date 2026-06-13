const fs = require('fs');
const path = require('path');

const A = path.join(__dirname, 'assets');
const S = path.join(__dirname, 'src');
const b64 = (name) => fs.readFileSync(path.join(A, name), 'utf8').trim();

const fonts = {};
['archivo', 'grotesk', 'caveat', 'dmmono'].forEach((n) => {
  fonts[n] = b64(`${n}.fontb64`);
});

const metaPath = path.join(A, 'img-meta.json');
const imgMeta = fs.existsSync(metaPath)
  ? JSON.parse(fs.readFileSync(metaPath, 'utf8'))
  : {};

const imgs = {};
['profile', 'proj1', 'proj2', 'proj3'].forEach((n) => {
  const mime = imgMeta[n] || 'image/jpeg';
  imgs[n] = `data:${mime};base64,` + b64(`${n}.b64`);
});

const matter = fs.readFileSync(path.join(A, 'matter.min.js'), 'utf8');
const css = fs.readFileSync(path.join(S, 'style.css'), 'utf8');
const app = fs.readFileSync(path.join(S, 'app.js'), 'utf8');

const fontEntries = [
  ['archivo', 'Archivo Black', 400],
  ['grotesk', 'Space Grotesk', 700],
  ['caveat', 'Caveat', 600],
  ['dmmono', 'DM Mono', 400],
];

const font_css = fontEntries
  .map(([key, fam, w]) =>
    `@font-face{font-family:'${fam}';font-weight:${w};font-display:swap;` +
    `src:url(data:font/woff2;base64,${fonts[key]}) format('woff2');}`
  )
  .join('\n');

const img_js = 'window.__IMGS=' + JSON.stringify(imgs) + ';';

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>RICKY JD — drag the chaos back together</title>
<meta name="description" content="A physics-based portfolio. Everything fell down. Put it back.">
<style>${font_css}${css}</style>
</head>
<body>
  <canvas id="confetti"></canvas>
  <div id="ghosts"></div>
  <div id="stage"></div>

  <header id="hud">
    <div class="brand">RICKY JD<em>EVERYTHING FELL</em></div>
    <div class="hint">drag the pieces back where they belong &#8595;</div>
    <div id="progress"><div class="bar"><i></i></div><span id="count">0 / 0 pieces placed</span></div>
  </header>

  <div id="topRight">
    <button class="btn" id="tiltBtn" title="Tilt gravity">&#128241; TILT</button>
    <button class="btn" id="soundBtn" title="Toggle sound">&#128263;</button>
  </div>

  <button class="btn" id="shakeBtn">&#127744; Shake it up</button>

  <div id="toast">&#129513; The portfolio collapsed. <b>Drag each piece into its dashed outline</b> to rebuild it.</div>

  <div id="celebrate">
    <div class="msg">YOU FOUND ME.<br><em>NOW LET'S BUILD TOGETHER.</em></div>
    <a class="cta" href="mailto:leoharsha2006@gmail.com">Let's Talk &#8594;</a>
    <button class="again" id="againBtn">or knock it all down again &#127744;</button>
  </div>

<script>${matter}</script>
<script>${img_js}</script>
<script>${app}</script>
</body>
</html>`;

fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('built index.html:', Math.floor(html.length / 1024), 'KB');
