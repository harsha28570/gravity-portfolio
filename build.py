#!/usr/bin/env python3
"""Rebuild index.html from src/ + assets/. Run: python3 build.py"""
import pathlib

A = pathlib.Path('assets'); S = pathlib.Path('src')
def b64(p): return (A/p).read_text().strip()

fonts = {n: b64(f'{n}.fontb64') for n in ['archivo','grotesk','caveat','dmmono']}
import json
meta = json.loads((A/'img-meta.json').read_text()) if (A/'img-meta.json').exists() else {}
imgs  = {n: f"data:{meta.get(n,'image/jpeg')};base64," + b64(f'{n}.b64') for n in ['profile','proj1','proj2','proj3']}
matter = (A/'matter.min.js').read_text()
css = (S/'style.css').read_text()
app = (S/'app.js').read_text()

font_css = "".join(
  f"@font-face{{font-family:'{fam}';font-weight:{w};font-display:swap;"
  f"src:url(data:font/woff2;base64,{fonts[key]}) format('woff2');}}\n"
  for key, fam, w in [('archivo','Archivo Black',400),('grotesk','Space Grotesk',700),
                      ('caveat','Caveat',600),('dmmono','DM Mono',400)])

img_js = "window.__IMGS=" + str(imgs).replace("'", '"') + ";"

html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>RICKY JD — drag the chaos back together</title>
<meta name="description" content="A physics-based portfolio. Everything fell down. Put it back.">
<style>{font_css}{css}</style>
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

<script>{matter}</script>
<script>{img_js}</script>
<script>{app}</script>
</body>
</html>"""

pathlib.Path('index.html').write_text(html)
print('built index.html:', len(html)//1024, 'KB')
