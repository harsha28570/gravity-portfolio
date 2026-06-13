/* =====================================================================
   GRAVITY PORTFOLIO — everything falls; drag pieces home to reveal it.
   Matter.js does the physics math; HTML/CSS renders the visuals.
   ===================================================================== */
(() => {
const { Engine, World, Bodies, Body, Events, Runner } = Matter;

const stage   = document.getElementById('stage');
const ghosts  = document.getElementById('ghosts');
const fxCv    = document.getElementById('confetti');
const fxCtx   = fxCv.getContext('2d');

let W = innerWidth, H = innerHeight;
const MOBILE = Math.min(W, H) < 720 || ('ontouchstart' in window && W < 900);
const S = MOBILE ? Math.max(.62, Math.min(W, H) / 880) : Math.max(.72, Math.min(W / 1500, H / 950, 1));

/* ---------------- engine ---------------- */
const engine = Engine.create();
engine.gravity.y = 1.5;
engine.positionIterations = MOBILE ? 4 : 6;
engine.velocityIterations = MOBILE ? 3 : 4;
const world = engine.world;

let walls = [];
function buildWalls(){
  walls.forEach(w => World.remove(world, w));
  const t = 200, opt = { isStatic:true, friction:.9, restitution:.3 };
  walls = [
    Bodies.rectangle(W/2, H + t/2 - 4, W*3, t, opt),          // floor
    Bodies.rectangle(-t/2, H/2, t, H*4, opt),                  // left
    Bodies.rectangle(W + t/2, H/2, t, H*4, opt),               // right
    Bodies.rectangle(W/2, -H*2.5, W*3, t, opt),                // ceiling (way up, for tilt mode)
  ];
  World.add(world, walls);
}
buildWalls();

/* ---------------- layout: "home" positions (fractions of viewport) ---- */
/* Desktop composition: name top-center, polaroid left, stickies right
   column, projects bottom row, quote/resume/contact/pills around. */
function homes(){
  if (!MOBILE) return {
    name:    [.42, .14], polaroid:[.13, .25],
    sticky1: [.815,.135], sticky2:[.945,.155], sticky3:[.815,.345], sticky4:[.945,.365],
    proj1:   [.215,.715], proj2:[.475,.735], proj3:[.735,.715],
    contact: [.42, .345], resume:[.13, .56], quote:[.55, .50],
    pillgh:  [.235,.50], pillx:[.325,.53], pilldr:[.415,.50],
    badge:   [.915,.62],
  };
  return { // mobile: tighter vertical stack, fewer pieces
    name:    [.50,.10], polaroid:[.26,.30],
    sticky1: [.74,.27], sticky2:[.74,.47],
    proj1:   [.28,.62], proj2:[.72,.70],
    contact: [.50,.88], badge:[.24,.86],
  };
}

/* ---------------- piece definitions ---------------- */
const IMG = window.__IMGS || {};
const DEFS = [
  { id:'name', w:330, h:190, mass:8, rest:.25, label:'NAME CARD', html:`
     <div class="inner el-name papered">
       <h1>RICKY<br><span>JD</span></h1>
       <p>Web Developer & AI Agents Builder</p>
       <div class="corner">Premium ✷</div>
     </div>`},
  { id:'polaroid', w:215, h:258, mass:9, rest:.18, spin:.3, label:'PHOTO', html:`
     <div class="inner el-polaroid">
       <span class="tape"></span>
       <img src="${IMG.profile||''}" alt="Ricky JD">
       <figcaption>that's me ↑</figcaption>
     </div>`},
  { id:'sticky1', w:200, h:200, mass:2, rest:.32, fr:.02, label:'SKILL', html:stick('Frontend 💻',['Next.js 14','TypeScript','Tailwind CSS','React'])},
  { id:'sticky2', w:200, h:200, mass:2, rest:.32, fr:.02, label:'SKILL', html:stick('AI Agents 🤖',['Voice Agents','Smart Chatbots','Workflow Auto','LLM APIs'])},
  { id:'sticky3', w:200, h:200, mass:2, rest:.32, fr:.02, label:'SKILL', mob:false, html:stick('Motion ✨',['Framer Motion','GSAP','Interactive UI','CSS Anims'])},
  { id:'sticky4', w:200, h:200, mass:2, rest:.32, fr:.02, label:'SKILL', mob:false, html:stick('Design 🎨',['Quiet Luxury','UI/UX','Figma','Premium Feel'])},
  { id:'proj1', w:280, h:360, mass:6, rest:.3, label:'PROJECT', html:proj('01','NIVA BOUTIQUE','Quiet luxury e-commerce with Zustand state & optimized UI.',['Next.js','Tailwind'],IMG.proj1,'')},
  { id:'proj2', w:280, h:360, mass:6, rest:.3, label:'PROJECT', html:proj('02','PORTFOLIO ROOM','Personal brand experience with custom layout.',['React','Framer'],IMG.proj2,'hl-red')},
  { id:'proj3', w:280, h:360, mass:6, rest:.3, label:'PROJECT', mob:false, html:proj('03','SAVEUR','Premium fine dining experience with AI-powered features.',['Next.js','AI'],IMG.proj3,'hl-green')},
  { id:'contact', w:300, h:120, mass:.8, rest:.4, drag:.03, delay:2200, label:'CONTACT', html:`
     <div class="inner el-contact papered">
       <small>let's build! ✉</small>
       <a href="mailto:leoharsha2006@gmail.com">leoharsha2006@gmail.com</a>
     </div>`},
  { id:'resume', w:230, h:120, mass:5, rest:.2, label:'CONTRA', mob:false, html:`
     <div class="inner el-resume">
       <span class="tab">hire me ↗</span>
       <div class="folder"><button id="dlResume" type="button">CONTRA PRO ↓</button></div>
     </div>`},
  { id:'quote', w:350, h:150, mass:1, rest:.35, drag:.04, spin:.6, label:'QUOTE', mob:false, html:`
     <div class="inner el-quote">
       <div class="holes"><i></i><i></i><i></i></div>
       <p>I build premium websites and the AI-powered agents that run them.</p>
       <cite>— Ricky JD</cite>
     </div>`},
  { id:'pillgh', w:138, h:46, mass:.5, rest:.45, delay:2600, label:'', mob:false, html:`<div class="inner el-pill gh"><span class="dot"></span>@harsha28570</div>`},
  { id:'pillx',  w:122, h:46, mass:.5, rest:.45, delay:2900, label:'', mob:false, html:`<div class="inner el-pill x"><span class="dot"></span>Contra PRO</div>`},
  { id:'pilldr', w:128, h:46, mass:.5, rest:.45, delay:3200, label:'', mob:false, html:`<div class="inner el-pill dr"><span class="dot"></span>Ricky JD</div>`},
  { id:'badge', w:150, h:150, mass:4, rest:.5, fr:.005, circle:true, label:'BADGE', html:`
     <div class="inner el-badge">${badgeSVG()}<span class="star">✦</span></div>`},
 ];
/* decorations — pure chaos, never placed */
const DECOS = MOBILE ? 2 : 5;

function stick(title, items){
  return `<div class="inner el-sticky"><h3>${title}</h3><ul>${items.map(i=>`<li>${i}</li>`).join('')}</ul></div>`;
}
function proj(no, name, desc, tags, img, cls){
  return `<div class="inner el-project papered ${cls}">
    <div class="shot"><span class="no">${no}</span><img src="${img||''}" alt="${name}"></div>
    <div class="meta"><h3>${name}</h3><p>${desc}</p>
      <div class="tags">${tags.map(t=>`<b>${t}</b>`).join('')}</div></div></div>`;
}
function badgeSVG(){
  return `<svg viewBox="0 0 100 100">
    <defs><path id="circ" d="M50,50 m-33,0 a33,33 0 1,1 66,0 a33,33 0 1,1 -66,0"/></defs>
    <text fill="#fff" font-size="11.5" font-family="Space Grotesk, sans-serif" font-weight="700" letter-spacing="3.1">
      <textPath href="#circ">AVAILABLE FOR PROJECTS • AVAILABLE FOR PROJECTS •</textPath>
    </text></svg>`;
}
function decoHTML(i){
  const c = ['#FF4444','#7AE582','#FFE566','#16130E','#4D9DE0'][i%5];
  const shapes = [
    `<svg viewBox="0 0 40 40"><path d="M20 1 24.7 14.3 38.8 14.6 27.6 23.1 31.7 36.6 20 28.6 8.3 36.6 12.4 23.1 1.2 14.6 15.3 14.3Z" fill="${c}" stroke="#16130E" stroke-width="2.4"/></svg>`,
    `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="${c}" stroke="#16130E" stroke-width="2.4"/></svg>`,
    `<svg viewBox="0 0 40 40"><path d="M20 3 37 35 3 35Z" fill="${c}" stroke="#16130E" stroke-width="2.4" stroke-linejoin="round"/></svg>`,
    `<svg viewBox="0 0 40 40"><rect x="5" y="5" width="30" height="30" rx="4" fill="${c}" stroke="#16130E" stroke-width="2.4"/></svg>`,
    `<svg viewBox="0 0 40 40"><path d="M8 20 Q20 2 32 20 Q20 38 8 20Z" fill="${c}" stroke="#16130E" stroke-width="2.4"/></svg>`,
  ];
  return `<div class="inner deco-star">${shapes[i%shapes.length]}</div>`;
}

/* ---------------- build pieces ---------------- */
const pieces = [];   // {def, body, el, home:{x,y}, placed, held, ghostEl}
const HOMES = homes();
const SNAP = (MOBILE ? 80 : 64);

function makePiece(def, isDeco, idx){
  const w = Math.round(def.w * S), h = Math.round(def.h * S);
  const el = document.createElement('div');
  el.className = 'piece' + (isDeco ? ' deco' : '');
  el.style.width = w+'px'; el.style.height = h+'px';
  el.style.fontSize = (16*S)+'px';
  el.innerHTML = def.html;
  el.style.transform = 'translate(-9999px,-9999px)';
  stage.appendChild(el);

  const x = W*.15 + Math.random()*W*.7;
  const y = -150 - Math.random()*500 - (def.delay||0)*.25;
  const opt = {
    friction: def.fr ?? .8,
    frictionAir: def.drag ?? .012,
    restitution: def.rest ?? .3,
    angle: (Math.random()*30-15) * Math.PI/180,
  };
  const body = def.circle
    ? Bodies.circle(x, y, w/2, opt)
    : Bodies.rectangle(x, y, w, h, opt);
  Body.setMass(body, (def.mass ?? 3) * S);
  Body.setVelocity(body, { x:(Math.random()-.5)*7, y:Math.random()*2 });
  Body.setAngularVelocity(body, (Math.random()-.5)*(def.spin ?? .12));

  const p = { def, body, el, w, h, isDeco, placed:false, held:false, home:null, ghostEl:null };
  if (!isDeco && HOMES[def.id]){
    const [fx, fy] = HOMES[def.id];
    p.home = { fx, fy };
    const g = document.createElement('div');
    g.className = 'ghost' + (def.circle ? ' round' : '');
    g.innerHTML = `<span>${def.label||''}</span>`;
    ghosts.appendChild(g);
    p.ghostEl = g;
  }
  pieces.push(p);

  // drop with stagger
  body.isSleeping = false;
  if (def.delay){ Body.setStatic(body, true);
    setTimeout(()=>{ Body.setStatic(body, false);
      Body.setVelocity(body,{x:(Math.random()-.5)*5,y:1}); }, def.delay); }
  World.add(world, body);
  return p;
}

const activeDefs = DEFS.filter(d => !MOBILE || d.mob !== false).filter(d => MOBILE ? HOMES[d.id] : true);
activeDefs.forEach(d => makePiece(d, false));
for (let i=0;i<DECOS;i++){
  makePiece({ id:'deco'+i, w:34+Math.random()*26, h:34+Math.random()*26,
    mass:.3, rest:.5, fr:.01, drag:.02, spin:.5, html:decoHTML(i),
    delay: 1200+Math.random()*2200 }, true);
}
const placeable = pieces.filter(p => p.home);
positionGhosts();

function homeXY(p){ return { x:p.home.fx*W, y:p.home.fy*H }; }
function positionGhosts(){
  placeable.forEach(p=>{
    const {x,y} = homeXY(p);
    const g = p.ghostEl;
    g.style.width = p.w+'px'; g.style.height = p.h+'px';
    g.style.left = (x-p.w/2)+'px'; g.style.top = (y-p.h/2)+'px';
  });
}

/* ---------------- render sync ---------------- */
Events.on(engine,'afterUpdate', ()=>{
  for (const p of pieces){
    if (p.placed || p.held) continue;
    const b = p.body;
    p.el.style.transform =
      `translate(${(b.position.x-p.w/2).toFixed(2)}px,${(b.position.y-p.h/2).toFixed(2)}px) rotate(${b.angle.toFixed(4)}rad)`;
    // out-of-bounds rescue
    if (b.position.y > H+600 || b.position.x < -600 || b.position.x > W+600){
      Body.setPosition(b,{x:W*.2+Math.random()*W*.6, y:-200});
      Body.setVelocity(b,{x:0,y:0});
    }
  }
  // collision sounds handled via events below
});
const runner = Runner.create();
Runner.run(runner, engine);

/* ---------------- drag (pointer events, multi-touch-safe single drag) -- */
let drag = null; // {p, dx, dy, px, py, vx, vy, t}
function pickAt(cx, cy){
  // topmost piece whose el contains the point — use elementFromPoint
  const el = document.elementFromPoint(cx, cy);
  if (!el) return null;
  const pieceEl = el.closest('.piece');
  if (!pieceEl) return null;
  return pieces.find(p => p.el === pieceEl) || null;
}
stage.addEventListener('pointerdown', e=>{
  if (e.target.closest('a,button')) return; // let links/buttons work once placed
  const p = pickAt(e.clientX, e.clientY);
  if (!p || drag) return;
  if (p.placed){ if (!p.isDeco) return; }   // placed content stays put
  e.preventDefault();
  stage.setPointerCapture(e.pointerId);
  drag = { p, id:e.pointerId,
    dx: p.body.position.x - e.clientX, dy: p.body.position.y - e.clientY,
    px:e.clientX, py:e.clientY, vx:0, vy:0, t:performance.now(),
    ang: p.body.angle };
  p.held = true; p.el.classList.add('held');
  Body.setStatic(p.body, true);
  if (p.ghostEl) p.ghostEl.classList.add('active');
  sfx('pick');
  moveHeld(e.clientX, e.clientY);
});
stage.addEventListener('pointermove', e=>{
  if (!drag || e.pointerId !== drag.id) return;
  const now = performance.now(), dt = Math.max(8, now-drag.t);
  drag.vx = (e.clientX-drag.px)/dt*16; drag.vy = (e.clientY-drag.py)/dt*16;
  drag.px = e.clientX; drag.py = e.clientY; drag.t = now;
  moveHeld(e.clientX, e.clientY);
});
function moveHeld(cx, cy){
  const { p, dx, dy } = drag;
  const x = cx+dx, y = cy+dy;
  Body.setPosition(p.body, {x,y});
  // ease rotation toward 0 while held
  drag.ang *= .88; Body.setAngle(p.body, drag.ang);
  p.el.style.transform = `translate(${x-p.w/2}px,${y-p.h/2}px) rotate(${drag.ang}rad)`;
  if (p.ghostEl){
    const hh = homeXY(p);
    const near = Math.hypot(x-hh.x, y-hh.y) < SNAP;
    p.ghostEl.classList.toggle('inRange', near);
  }
}
function endDrag(e){
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const { p } = drag;
  p.held = false; p.el.classList.remove('held');
  if (p.ghostEl) p.ghostEl.classList.remove('active','inRange');
  const pos = p.body.position;
  if (p.home){
    const hh = homeXY(p);
    if (Math.hypot(pos.x-hh.x, pos.y-hh.y) < SNAP){ place(p); drag=null; return; }
  }
  // back to physics with throw velocity
  Body.setStatic(p.body, false);
  Body.setVelocity(p.body, { x:clamp(drag.vx,-18,18), y:clamp(drag.vy,-18,18) });
  Body.setAngularVelocity(p.body, (Math.random()-.5)*.15);
  drag = null;
}
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------------- placement ---------------- */
let placedCount = 0;
function place(p, silent){
  const hh = homeXY(p);
  p.placed = true;
  Body.setStatic(p.body, true);
  Body.setPosition(p.body, hh); Body.setAngle(p.body, 0);
  p.el.classList.add('snapping');
  p.el.style.transform = `translate(${hh.x-p.w/2}px,${hh.y-p.h/2}px) rotate(0rad)`;
  setTimeout(()=>p.el.classList.remove('snapping'), 320);
  p.el.classList.add('placed','justPlaced');
  p.ghostEl.classList.add('done');
  if (!silent){
    const ck = document.createElement('div');
    ck.className = 'checkmark'; ck.textContent = '✓';
    p.el.appendChild(ck); setTimeout(()=>ck.remove(), 1500);
    burst(hh.x, hh.y, 16);
    sfx('place');
  }
  setTimeout(()=>p.el.classList.remove('justPlaced'), 800);
  placedCount = placeable.filter(q=>q.placed).length;
  updateHUD();
  if (placedCount === placeable.length) setTimeout(celebrate, 450);
}

/* ---------------- HUD ---------------- */
const countEl = document.getElementById('count');
const barEl = document.querySelector('#progress .bar i');
function updateHUD(){
  countEl.textContent = `${placedCount} / ${placeable.length} pieces placed`;
  barEl.style.width = (placedCount/placeable.length*100)+'%';
}
updateHUD();

/* ---------------- celebration ---------------- */
const celEl = document.getElementById('celebrate');
function celebrate(){
  runner.enabled = false; // pause physics — everything is placed
  placeable.forEach(p=>p.el.classList.add('celebrate'));
  setTimeout(()=>placeable.forEach(p=>p.el.classList.remove('celebrate')), 3200);
  placeable.forEach((p,i)=> setTimeout(()=>{ const h=homeXY(p); burst(h.x,h.y,12); }, i*90));
  bigConfetti();
  sfx('chime');
  celEl.classList.add('show');
}
document.getElementById('againBtn').addEventListener('click', ()=>{
  celEl.classList.remove('show'); shake();
});

/* ---------------- shake / reset ---------------- */
function shake(){
  celEl.classList.remove('show');
  runner.enabled = true;
  pieces.forEach(p=>{
    if (p.placed){
      p.placed = false;
      p.el.classList.remove('placed');
      p.ghostEl && p.ghostEl.classList.remove('done');
    }
    Body.setStatic(p.body, false);
    Body.setVelocity(p.body, { x:(Math.random()-.5)*26, y:-(8+Math.random()*16) });
    Body.setAngularVelocity(p.body, (Math.random()-.5)*.5);
  });
  placedCount = 0; updateHUD();
  sfx('thud');
}
document.getElementById('shakeBtn').addEventListener('click', shake);

/* ---------------- confetti / particles ---------------- */
let parts = [];
function sizeFx(){ fxCv.width = W*devicePixelRatio; fxCv.height = H*devicePixelRatio;
  fxCv.style.width=W+'px'; fxCv.style.height=H+'px'; fxCtx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0); }
sizeFx();
const COLORS = ['#FF4444','#7AE582','#FFE566','#4D9DE0','#16130E','#ffffff'];
function burst(x,y,n){
  for(let i=0;i<n;i++) parts.push({ x,y,
    vx:(Math.random()-.5)*9, vy:-Math.random()*9-2,
    s:3+Math.random()*5, r:Math.random()*Math.PI, vr:(Math.random()-.5)*.4,
    c:COLORS[i%COLORS.length], life:1, decay:.018+Math.random()*.015 });
}
function bigConfetti(){
  for(let i=0;i<140;i++) parts.push({ x:Math.random()*W, y:-20-Math.random()*200,
    vx:(Math.random()-.5)*4, vy:2+Math.random()*4,
    s:5+Math.random()*6, r:Math.random()*Math.PI, vr:(Math.random()-.5)*.3,
    c:COLORS[i%COLORS.length], life:1, decay:.004+Math.random()*.004 });
}
(function fxLoop(){
  requestAnimationFrame(fxLoop);
  if (!parts.length){ fxCtx.clearRect(0,0,W,H); return; }
  fxCtx.clearRect(0,0,W,H);
  parts = parts.filter(p=>p.life>0 && p.y<H+40);
  for(const p of parts){
    p.x+=p.vx; p.y+=p.vy; p.vy+=.18; p.r+=p.vr; p.life-=p.decay;
    fxCtx.save(); fxCtx.translate(p.x,p.y); fxCtx.rotate(p.r);
    fxCtx.globalAlpha = Math.max(0,p.life);
    fxCtx.fillStyle = p.c; fxCtx.fillRect(-p.s/2,-p.s/2,p.s,p.s*.65);
    fxCtx.restore();
  }
})();

/* ---------------- sound (WebAudio synth, no files) ---------------- */
let audio = null, soundOn = false;
const soundBtn = document.getElementById('soundBtn');
soundBtn.addEventListener('click', ()=>{
  soundOn = !soundOn;
  soundBtn.classList.toggle('on', soundOn);
  soundBtn.textContent = soundOn ? '🔊' : '🔇';
  if (soundOn && !audio) audio = new (window.AudioContext||window.webkitAudioContext)();
  if (soundOn) sfx('place');
});
function tone(f, dur, type='sine', gain=.15, when=0){
  if(!audio) return;
  const t = audio.currentTime + when;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(.001, t+dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t+dur+.02);
}
function noise(dur=.06, gain=.1){
  if(!audio) return;
  const n = audio.sampleRate*dur, buf = audio.createBuffer(1,n,audio.sampleRate);
  const d = buf.getChannelData(0);
  for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
  const s = audio.createBufferSource(); s.buffer = buf;
  const g = audio.createGain(); g.gain.value = gain;
  const f = audio.createBiquadFilter(); f.type='lowpass'; f.frequency.value=900;
  s.connect(f).connect(g).connect(audio.destination); s.start();
}
function sfx(kind){
  if (!soundOn || !audio) return;
  if (kind==='pick')  noise(.05,.08);
  if (kind==='thud')  { tone(85,.12,'sine',.18); noise(.08,.12); }
  if (kind==='tap')   noise(.03,.05);
  if (kind==='place') { tone(660,.09,'square',.06); tone(990,.16,'sine',.12,.05); }
  if (kind==='chime') [523,659,784,1047].forEach((f,i)=>tone(f,.5,'sine',.12,i*.13));
}
let lastThud = 0;
Events.on(engine,'collisionStart', ev=>{
  if (!soundOn) return;
  const now = performance.now();
  if (now - lastThud < 90) return;
  for (const pair of ev.pairs){
    const sp = Math.hypot(pair.bodyA.velocity.x-pair.bodyB.velocity.x,
                          pair.bodyA.velocity.y-pair.bodyB.velocity.y);
    if (sp > 4){ lastThud = now; sfx(sp>9?'thud':'tap'); break; }
  }
});

/* ---------------- tilt gravity (mobile) ---------------- */
const tiltBtn = document.getElementById('tiltBtn');
if ('ontouchstart' in window && (window.DeviceOrientationEvent)) tiltBtn.classList.add('show');
let tiltOn = false;
tiltBtn.addEventListener('click', async ()=>{
  if (!tiltOn){
    try{
      if (typeof DeviceOrientationEvent.requestPermission === 'function'){
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') return;
      }
      window.addEventListener('deviceorientation', onTilt);
      tiltOn = true; tiltBtn.classList.add('on');
    }catch(e){}
  } else {
    window.removeEventListener('deviceorientation', onTilt);
    tiltOn = false; tiltBtn.classList.remove('on');
    engine.gravity.x = 0; engine.gravity.y = 1.5;
  }
});
function onTilt(e){
  if (e.gamma == null || e.beta == null) return;
  engine.gravity.x = clamp(e.gamma/45, -1, 1) * 1.5;
  engine.gravity.y = clamp(e.beta/45, -1, 1) * 1.5;
}

/* ---------------- contra link ---------------- */
stage.addEventListener('click', e=>{
  if (e.target.id !== 'dlResume') return;
  const piece = pieces.find(p=>p.def.id==='resume');
  if (piece && !piece.placed) return;
  window.open('https://contra.com/harsha_ff7sbn30', '_blank', 'noopener');
});

/* ---------------- toast / resize ---------------- */
const toast = document.getElementById('toast');
setTimeout(()=>{ toast.classList.add('bye'); setTimeout(()=>toast.remove(), 700); }, 6000);

addEventListener('resize', ()=>{
  W = innerWidth; H = innerHeight;
  buildWalls(); sizeFx(); positionGhosts();
  placeable.forEach(p=>{ if (p.placed){
    const hh = homeXY(p);
    Body.setPosition(p.body, hh);
    p.el.style.transform = `translate(${hh.x-p.w/2}px,${hh.y-p.h/2}px) rotate(0rad)`;
  }});
});
})();
