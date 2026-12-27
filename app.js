const c = document.getElementById('game'), g = c.getContext('2d');
const W = c.width, H = c.height, HORIZON = 160;
const keys = { left: false, right: false };
const COLOURS = ['#1e90ff', '#f5f5f5', '#ffb000', '#8a2be2', '#00c27a'];
let x, speed, distance, cars, crashed, last = 0, best = 0;
const pick = a => a[Math.floor(Math.random() * a.length)];
const spawn = z => ({ z, lane: pick([-0.6, 0, 0.6]), colour: pick(COLOURS) });
function reset() { x = 0; speed = 0; distance = 0; crashed = false; cars = [spawn(1), spawn(1.55)]; }

// Sound: everything is generated here, so there are no audio files
let audio, master, engine, step = 0, next = 0, muted = false;
function startAudio() {
  if (audio) { audio.resume(); return; }
  audio = new (window.AudioContext || window.webkitAudioContext)();
  master = audio.createGain(); master.connect(audio.destination);
  engine = audio.createOscillator(); engine.type = 'sawtooth';
  const v = audio.createGain(); v.gain.value = 0.04;
  engine.connect(v).connect(master); engine.start();
  next = audio.currentTime;
}
function note(freq, t, len, vol, type, slide) {
  const o = audio.createOscillator(), v = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(v).connect(master); o.start(t); o.stop(t + len);
}
function music() {
  if (!audio) return;
  engine.frequency.value = crashed ? 30 : 45 + speed * 110;
  if (next < audio.currentTime) next = audio.currentTime;
  while (next < audio.currentTime + 0.15) {
    const root = [55, 55, 43.65, 49][Math.floor(step / 16) % 4];
    if (step % 4 === 0) note(150, next, 0.15, 0.5, 'sine', 40);      // kick
    if (step % 8 === 4) note(220, next, 0.1, 0.2, 'square', 90);     // snare
    if (step % 2 === 0) note(root * 2, next, 0.12, 0.15, 'sawtooth'); // bass
    note(root * [8, 10, 12, 16][step % 4], next, 0.09, 0.04, 'square'); // lead
    next += 0.125; step++;
  }
}

const roadHalf = p => 20 + p * 290;
const curve = () => Math.sin(distance / 25) * 130;
const centre = p => W / 2 + curve() * (1 - p) ** 2 - x * roadHalf(p);
function shape(colour, pts) {
  g.fillStyle = colour; g.beginPath();
  pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.fill();
}
const quad = (col, x1, w1, y1, x2, w2, y2) =>
  shape(col, [[x1 - w1, y1], [x1 + w1, y1], [x2 + w2, y2], [x2 - w2, y2]]);
const rect = (col, a, b, w, h) => { g.fillStyle = col; g.fillRect(a, b, w, h); };

// Rear view of a sports car; s is its width
function car(cx, y, s, colour) {
  const X = n => cx + n * s, Y = n => y - n * s;
  shape('rgba(0,0,0,.4)', [[X(-.58), y], [X(.58), y], [X(.48), Y(.12)], [X(-.48), Y(.12)]]);
  rect('#0a0a0a', X(-.48), Y(.2), s * .18, s * .2); rect('#0a0a0a', X(.3), Y(.2), s * .18, s * .2);
  shape(colour, [[X(-.5), Y(.12)], [X(.5), Y(.12)], [X(.48), Y(.36)], [X(.36), Y(.42)], [X(-.36), Y(.42)], [X(-.48), Y(.36)]]);
  shape(colour, [[X(-.34), Y(.4)], [X(.34), Y(.4)], [X(.22), Y(.64)], [X(-.22), Y(.64)]]);
  shape('#132238', [[X(-.28), Y(.43)], [X(.28), Y(.43)], [X(.19), Y(.6)], [X(-.19), Y(.6)]]);
  shape('rgba(255,255,255,.3)', [[X(-.18), Y(.44)], [X(-.04), Y(.44)], [X(.06), Y(.59)], [X(-.08), Y(.59)]]);
  rect('#ff1f1f', X(-.44), Y(.33), s * .22, s * .06); rect('#ff1f1f', X(.22), Y(.33), s * .22, s * .06);
  rect('#eee', X(-.11), Y(.29), s * .22, s * .08);
  rect('#222', X(-.42), Y(.17), s * .84, s * .05);
}
function palm(px, y, s) {
  rect('#3b2316', px - s * .04, y - s, s * .08, s);
  for (const d of [-.45, -.25, .25, .45])
    shape('#0d3b2a', [[px, y - s], [px + d * s, y - s * 1.15], [px + d * s * 1.2, y - s * .8]]);
}
function scenery() {
  const sky = g.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, '#2b1055'); sky.addColorStop(1, '#ff8a5c');
  rect(sky, 0, 0, W, HORIZON);
  g.fillStyle = '#ffd36e'; g.beginPath(); g.arc(470, 115, 38, 0, 7); g.fill();
  for (let i = -2; i < 20; i++) {
    const h = 30 + (i * 37 + 200) % 70, bx = i * 45 - curve() * .3;
    rect('#1a1033', bx, HORIZON - h, 40, h);
    for (let wy = HORIZON - h + 8; wy < HORIZON - 8; wy += 14)
      rect('#ffd36e', bx + 8 + (wy % 3) * 8, wy, 4, 5);
  }
}

function update(dt) {
  if (crashed) return;
  speed = Math.min(1, speed + dt * 0.3);
  distance += speed * dt * 30;
  x += (keys.right - keys.left) * dt * 1.8;
  x -= curve() / 130 * speed * dt * 0.7;
  x = Math.max(-1.4, Math.min(1.4, x));
  if (Math.abs(x) > 1) speed = Math.min(speed, 0.35);
  for (const o of cars) {
    o.z -= speed * dt * 0.6;
    if (o.z < 0.08 && o.z > -0.02 && Math.abs(o.lane - x) < 0.4) {
      crashed = true; best = Math.max(best, Math.floor(distance));
      if (audio) note(120, audio.currentTime, 0.6, 0.6, 'sawtooth', 20);
    }
    if (o.z < -0.1) Object.assign(o, spawn(o.z + 1.1));
  }
}

function draw() {
  scenery();
  for (let y = HORIZON; y < H; y += 4) {
    const p = (y - HORIZON) / (H - HORIZON), n = (y + 4 - HORIZON) / (H - HORIZON);
    const stripe = Math.floor(10 / (p + 0.15) + distance) % 2;
    rect(stripe ? '#c2a36b' : '#cfb27a', 0, y, W, 5);
    quad(stripe ? '#bbb' : '#777', centre(p), roadHalf(p) * 1.14, y, centre(n), roadHalf(n) * 1.14, y + 5);
    quad('#333340', centre(p), roadHalf(p), y, centre(n), roadHalf(n), y + 5);
    if (stripe) for (const l of [-.33, .33])
      quad('#ffe066', centre(p) + l * roadHalf(p), .5 + p * 3, y, centre(n) + l * roadHalf(n), .5 + n * 3, y + 5);
  }
  for (let i = 5; i >= 0; i--) {
    const z = ((i / 6 - distance / 50) % 1 + 1) % 1, p = (1 - z) ** 2;
    for (const side of [-1.4, 1.4])
      palm(centre(p) + side * roadHalf(p), HORIZON + p * (H - HORIZON), 15 + p * 170);
  }
  for (const o of [...cars].sort((a, b) => b.z - a.z)) {
    if (o.z > 1 || o.z < 0) continue;
    const p = (1 - o.z) ** 2;
    car(centre(p) + o.lane * roadHalf(p), HORIZON + p * (H - HORIZON - 20), 12 + p * 125, o.colour);
  }
  car(W / 2, H - 8, 150, '#e10032');
  g.fillStyle = '#fff'; g.font = 'bold 20px system-ui'; g.textAlign = 'left';
  g.fillText(`Score ${Math.floor(distance)}   Best ${best}`, 12, 28);
  g.textAlign = 'right'; g.fillText(`${Math.round(speed * 220)} km/h`, W - 12, 28);
  g.textAlign = 'center';
  if (!audio) g.fillText('Press a key or button for sound (M mutes)', W / 2, 60);
  if (crashed) g.fillText('Wasted your paint! Space or a button to restart', W / 2, 90);
}

function loop(t) {
  update(Math.min((t - last) / 1000 || 0, 0.05)); last = t;
  draw(); music(); requestAnimationFrame(loop);
}
addEventListener('keydown', e => {
  startAudio();
  if (e.key === 'ArrowLeft') keys.left = true;
  if (e.key === 'ArrowRight') keys.right = true;
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
  if (e.key === ' ' && crashed) reset();
  if (e.key.toLowerCase() === 'm') { muted = !muted; master.gain.value = muted ? 0 : 1; }
});
addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft') keys.left = false;
  if (e.key === 'ArrowRight') keys.right = false;
});
for (const side of ['left', 'right']) {
  const b = document.getElementById(side);
  b.onpointerdown = () => { startAudio(); if (crashed) reset(); keys[side] = true; };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys[side] = false;
  b.onclick = startAudio;
}
document.addEventListener('visibilitychange', () => audio && (document.hidden ? audio.suspend() : audio.resume()));
reset(); requestAnimationFrame(loop);
