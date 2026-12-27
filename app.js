const c = document.getElementById('game'), g = c.getContext('2d');
const W = c.width, H = c.height, HORIZON = 150;
const keys = { left: false, right: false };
let x, speed, distance, cars, crashed, last = 0;

function reset() { x = 0; speed = 0; distance = 0; crashed = false;
  cars = [{ z: 1, lane: -0.5 }, { z: 1.5, lane: 0.5 }]; }

// p: 0 = horizon, 1 = bottom of screen. This one number fakes the 3D.
const roadHalf = p => 20 + p * 280;
const curve = () => Math.sin(distance / 25) * 120;
const centre = p => W / 2 + curve() * (1 - p) ** 2 - x * roadHalf(p);

function quad(colour, x1, w1, y1, x2, w2, y2) {
  g.fillStyle = colour; g.beginPath();
  g.moveTo(x1 - w1, y1); g.lineTo(x1 + w1, y1);
  g.lineTo(x2 + w2, y2); g.lineTo(x2 - w2, y2); g.fill();
}
function car(cx, y, s, colour) {
  g.fillStyle = '#000'; g.fillRect(cx - s/2, y - s*.2, s*.2, s*.2);
  g.fillRect(cx + s*.3, y - s*.2, s*.2, s*.2);
  g.fillStyle = colour; g.fillRect(cx - s*.45, y - s*.45, s*.9, s*.3);
  g.fillRect(cx - s*.25, y - s*.65, s*.5, s*.22);
}

function update(dt) {
  if (crashed) return;
  speed = Math.min(1, speed + dt * 0.3);
  distance += speed * dt * 30;
  x += (keys.right - keys.left) * dt * 1.8;
  x -= curve() / 120 * speed * dt * 0.7;   // bends push you outward
  x = Math.max(-1.4, Math.min(1.4, x));
  if (Math.abs(x) > 1) speed = Math.min(speed, 0.35); // grass is slow
  for (const o of cars) {
    o.z -= speed * dt * 0.6;
    if (o.z < 0.08 && o.z > -0.02 && Math.abs(o.lane - x) < 0.35) crashed = true;
    if (o.z < -0.1) { o.z += 1.1; o.lane = [-0.6, 0, 0.6][Math.floor(Math.random() * 3)]; }
  }
}

function draw() {
  g.fillStyle = '#29adff'; g.fillRect(0, 0, W, HORIZON);
  for (let y = HORIZON; y < H; y += 4) {
    const p = (y - HORIZON) / (H - HORIZON), n = (y + 4 - HORIZON) / (H - HORIZON);
    const stripe = Math.floor(10 / (p + 0.15) + distance) % 2;
    g.fillStyle = stripe ? '#008751' : '#00a35f'; g.fillRect(0, y, W, 5);
    quad(stripe ? '#ff004d' : '#fff', centre(p), roadHalf(p) * 1.12, y, centre(n), roadHalf(n) * 1.12, y + 5);
    quad('#5f574f', centre(p), roadHalf(p), y, centre(n), roadHalf(n), y + 5);
    if (stripe) quad('#fff', centre(p), 1 + p * 4, y, centre(n), 1 + n * 4, y + 5);
  }
  for (const o of [...cars].sort((a, b) => b.z - a.z)) {
    if (o.z > 1 || o.z < 0) continue;
    const p = (1 - o.z) ** 2;
    car(centre(p) + o.lane * roadHalf(p), HORIZON + p * (H - HORIZON - 20), 12 + p * 110, '#ffec27');
  }
  car(W / 2, H - 10, 120, '#ff004d');
  g.fillStyle = '#000'; g.font = 'bold 22px system-ui'; g.textAlign = 'left';
  g.fillText('Score ' + Math.floor(distance), 12, 30);
  if (crashed) { g.textAlign = 'center';
    g.fillText('Crash! Press space or a button to restart', W / 2, 90); }
}

function loop(t) {
  update(Math.min((t - last) / 1000 || 0, 0.05)); last = t;
  draw(); requestAnimationFrame(loop);
}

addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') keys.left = true;
  if (e.key === 'ArrowRight') keys.right = true;
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
  if (e.key === ' ' && crashed) reset();
});
addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft') keys.left = false;
  if (e.key === 'ArrowRight') keys.right = false;
});
for (const side of ['left', 'right']) {
  const b = document.getElementById(side);
  b.onpointerdown = () => { if (crashed) reset(); keys[side] = true; };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys[side] = false;
}
reset(); requestAnimationFrame(loop);
