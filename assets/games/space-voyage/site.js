(() => {
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
/* What fills the screen at each place. `sky` is its colour. `back` is a whole sky of its own, behind the stars. A body is solid and in front
   of them: where its middle sits (share of the screen), how big it is, and how far it's turned. `rocks` is how many are about. */
const LOOK = [
  { sky: '#0c2f66', x: .67, y: .54, size: 1.3, rocks: 5 }, { sky: '#39414d', x: .74, y: .44, size: 1.2, rocks: 9 }, { sky: '#8a5314', x: .76, y: .62, size: 1.55, rocks: 5 },
  { sky: '#7a4a1e', x: .66, y: .4, size: 1.08, rocks: 7 }, { sky: '#7e2c10', x: .8, y: .42, size: 1.5, rocks: 7 }, { sky: '#4a3a2a', x: .72, y: .38, size: .74, rocks: 24 },
  { sky: '#6b4720', x: .84, y: .52, size: 1.9, rocks: 7 }, { sky: '#5e4b26', x: .68, y: .46, size: 2.25, turn: -13, rocks: 12 }, { sky: '#0f5a4a', x: .72, y: .5, size: 1.24, turn: 6, rocks: 8 },
  { sky: '#133a96', x: .77, y: .58, size: 1.5, rocks: 9 }, { sky: '#2a4256', x: .7, y: .46, size: .74, turn: 24, rocks: 14 }, { sky: '#6a2a1c', back: 'wall', rocks: 9 },
  { sky: '#1d3d5c', x: .72, y: .34, size: .5, turn: 27, rocks: 9 }, { sky: '#14284c', back: 13, rocks: 7 }, { sky: '#3a1240', back: 14, rocks: 8 },
  { sky: '#123a4c', x: .66, y: .42, size: 1.5, spin: 1, rocks: 7 }, { sky: '#24508c', x: .7, y: .42, size: 1.5, rocks: 8 }, { sky: '#4a1008', back: 17, rocks: 10 },
  { sky: '#231c44', back: 18, rocks: 7 }, { sky: '#2c1244', x: .66, y: .42, size: 1.75, rocks: 8 }, { sky: '#4a2610', back: 20, x: .71, y: .44, size: 1.3, rocks: 10 },
  { sky: '#101c3c', back: 21, rocks: 5 }, { sky: '#120a26', back: 22, rocks: 3 }];
const N = PLACES.length, voyage = $('voyage'), hero = $('hero'), join = $('join');
let W = innerWidth, H = innerHeight, narrow = W <= 760, dpr = Math.min(2, devicePixelRatio || 1);

/* The pictures are fetched as you get near. Earth is laid out bigger than it's flown past, because it starts out filling the foot of the screen. */
const FOLDER = '/assets/games/space-voyage/', GROWN = i => i ? 1 : 1.45, sharp = wide => wide * (devicePixelRatio || 1) > 1050;
const open = (im, first, other) => { im.onerror = () => { im.onerror = null; im.src = FOLDER + other; }; im.src = FOLDER + first; };
const two = i => String(i).padStart(2, '0'), body = (im, i, wide) => sharp(wide) ? open(im, `b${two(i)}-big.avif`, `b${two(i)}.webp`) : im.src = `${FOLDER}b${two(i)}.webp`;
const back = (im, k) => { const t = narrow ? '-tall' : ''; open(im, `k${k}${t}.avif`, `k${k}${t}.webp`); };
const picture = (into, i) => { const im = new Image(); im.alt = ''; im.decoding = 'async'; $(into).append(im); return im; };
const bodies = LOOK.map((l, i) => l.size ? picture('places', i) : null), backs = LOOK.map((l, i) => l.back ? picture('backs', i) : null); backs[11].className = 'wall'; backs[21].className = 'faint';
const unit = () => narrow ? W * 1.02 : clamp(W * .6, H * .94, H * 1.25), widthOf = i => unit() * LOOK[i].size;
const fetchOne = k => { const l = LOOK[k]; if (!l) return; if (bodies[k] && !bodies[k].src) { bodies[k].onload = () => fit(k); body(bodies[k], k, widthOf(k) * GROWN(k)); } if (backs[k] && !backs[k].src) l.back === 'wall' ? backs[k].src = FOLDER + 'wall.webp' : back(backs[k], l.back); };
const fetchNear = i => { for (let k = i - 1; k <= i + 5; k++) fetchOne(k); };
/** Lays a body out at the size it's shown, so the browser draws it sharp. */
const fit = i => { const im = bodies[i], w = widthOf(i) * GROWN(i); im.style.width = w + 'px'; im.tall = im.naturalWidth ? w * im.naturalHeight / im.naturalWidth : w; im.style.margin = `${-im.tall / 2}px 0 0 ${-w / 2}px`; };
const loose = ['rocks', 'near'].map(n => { const im = new Image(); im.src = `${FOLDER}${n}.webp`; return im; });
fetchNear(0);
PLACES.forEach((p, i) => {
  const a = document.createElement('a'); a.href = '#voyage'; a.setAttribute('aria-label', p[0]);
  a.onclick = e => { e.preventDefault(); scrollTo({ top: placeTop(i), behavior: still ? 'auto' : 'smooth' }); };
  $('rail').append(a);
  const li = document.createElement('li'); li.textContent = `${p[0]}. ${p[1]}`; $('reader').append(li);
});
const dots = [...$('rail').children];
let vTop = 0, vLen = 1, jTop = 0, headTop = 0;
const measure = () => {
  W = innerWidth; H = innerHeight; narrow = W <= 760; dpr = Math.min(2, devicePixelRatio || 1);
  vTop = voyage.offsetTop; vLen = voyage.offsetHeight - H; jTop = join.offsetTop; headTop = join.querySelector('h2').getBoundingClientRect().top + scrollY;
  for (const c of [stars, ship, flame, map, halo]) { const r = c.getBoundingClientRect(); c.width = Math.round((c === stars || c === ship ? W : r.width) * dpr); c.height = Math.round((c === stars || c === ship ? H : r.height) * dpr); }
  drawMap.w = 0; bodies.forEach((im, i) => im && fit(i));
};
const placeTop = i => vTop + vLen * (i + .5) / N;

/* The rockets, and each one's engines in its picture (900 by 1500): across, down, and half the flame's width where it leaves the nozzle.
   The pictures hold the hull alone. Every flame is drawn live. */
const ENGINES = { classic: [[450, 916, 92]], 's1-stellaris': [[453, 972, 30]], 's1-nova': [[450, 874, 36]], 's1-titan': [[125, 986, 42], [304, 906, 26], [450, 986, 54], [596, 906, 26], [775, 986, 42]], 's1-eclipse': [[450, 896, 28]], 's1-vanguard': [[450, 986, 42]], 's1-avalanche': [[450, 896, 36]] };
const reach = half => 100 + half * 6.4;
/* A rocket in one of its skins. 0 is the Original, 1 its own colour, 2 Stealth, 3 Gold, 4 its special finish. */
const made = {}, by = (key, look = 0) => made[key + look] ||= { key, look, outer: ROCKETS.find(r => r[0] === key)[1][look][1], core: ROCKETS.find(r => r[0] === key)[1][look][2], im: new Image(), engines: ENGINES[key], trail: [], lean: 0, lastX: null, seen: 0 };
const hullFile = r => `/assets/games/space-voyage/${r.key}${r.look ? '-' + r.look : ''}.webp?v=8`;
/* You fly the Classic. The others are fetched when you get near their section. */
const lead = by('classic'), fetchRocket = r => { if (!r.im.src) r.im.src = hullFile(r); };
fetchRocket(lead);
const WINGS = [['s1-vanguard', -.17, .1, .6], ['s1-nova', .17, .1, .6, 3], ['s1-titan', -.3, .24, .48], ['s1-stellaris', .3, .24, .48], ['s1-eclipse', -.41, .4, .4], ['s1-avalanche', .41, .4, .4]].map(([k, x, y, tall, look]) => [by(k, look), x, y, tall]);
/** The rest of the fleet, in a wedge either side of the Classic, for the last page. */
function wings(c, x, y, tall, lean, time, flat) {
  WINGS.forEach((w, i) => {
    if (narrow && i > 3) return; const out = narrow ? Math.sign(w[1]) * (i < 2 ? .27 : .4) : w[1], drop = (narrow ? [.3, .3, .02, .02][i] : w[2]) * flat; const r = w[0];
    rocket(c, r, x + out * W + steer * (60 + i * 6), y + drop * tall + (still ? 0 : Math.sin(time * 1.1 + i * 1.9) * 7), tall * w[3] * (narrow ? .74 : 1), lean * .8, 1, time + i, PARKED[i]);
  });
}

const stars = $('stars'), ship = $('ship'), flame = $('flame'), map = $('map'), deck = $('deck'), halo = $('halo');
const field = Array.from({ length: 420 }, () => ({ x: Math.random(), y: Math.random(), z: .15 + Math.random() ** 2.2 * .85, t: Math.random() * 6 }));

/* Fire, worked out for every pixel by the graphics chip, then stamped behind each engine. One sheet holds them all: the two rockets in flight
   on the left, eight small ones for parked rockets on the right. Sizes across and along are in nozzle widths. */
const FLIGHT = [0, 512].map(x => ({ x, y: 0, w: 512, h: 768, wide: 6, long: 10 })), PARKED = Array.from({ length: 8 }, (_, i) => ({ x: 1024 + (i % 4) * 192, y: (i >> 2) * 384, w: 192, h: 384, wide: 3, long: 7 }));
const fire = (() => {
  const sheet = document.createElement('canvas'); sheet.width = 1792; sheet.height = 768; const gl = sheet.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const part = (kind, code) => { const o = gl.createShader(kind); gl.shaderSource(o, code); gl.compileShader(o); return o; }, prog = gl.createProgram();
  gl.attachShader(prog, part(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 at; void main(){ at = vec2(p.x, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }'));
  gl.attachShader(prog, part(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 at; uniform vec2 size; uniform vec3 outer, core, bend; uniform float time, seed;
    float dice(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    float cloud(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + vec2(1., 1.)), f.x), f.y); }
    float smoke(vec2 p){ return cloud(p) * .55 + cloud(p * 2.03 + 7.1) * .29 + cloud(p * 4.1 + 3.7) * .16; }
    void main(){
      float s = at.y, x = at.x * size.x, y = s * size.y, q = s * 3.;
      float path = bend.x * q * (q - 2.) * (q - 3.) * .5 - bend.y * q * (q - 1.) * (q - 3.) * .5 + bend.z * q * (q - 1.) * (q - 2.) / 6.;
      x -= path;
      float flick = .93 + .07 * sin(time * 23. + seed) * cloud(vec2(time * 9., seed)), e = s / flick;
      float n = smoke(vec2(x * .8 + seed * 5., y * .5 - time * 6.5)) - .5, fine = smoke(vec2(x * 1.7 + 9. + seed, y * .85 - time * 9.5)) - .5;
      x += n * 1.1 * s;
      float body = (.86 + .75 * smoothstep(0., .22, e)) * pow(max(1. - e, 0.), .8);
      float d = abs(x) / max(body, .001), v = (1. - pow(d, 1.5)) * (1.08 - e * .55) + (n * .95 + fine * .7) * smoothstep(.12, 1., e);
      v *= smoothstep(1.02, .8, e);
      float heat = clamp(v, 0., 1.), inner = clamp((1. - abs(x) / max(.62 * (1. - e * 1.55), .001)) * 1.5, 0., 1.) * step(e, .64);
      vec3 rim = outer * outer * vec3(1., .9, .95), c = mix(rim, outer, smoothstep(.05, .4, heat)); c = mix(c, core, smoothstep(.45, .85, heat)); c = mix(c, vec3(1.), inner * .85);
      float a = smoothstep(.0, .62, heat), halo = exp(-max(abs(x) - body * .6, 0.) * 1.5) * pow(max(1. - s, 0.), 1.6) * .5 * smoothstep(1., .5, abs(at.x)) * smoothstep(0., .22, s);
      vec3 light = min(c * a + outer * halo * (1. - a), 1.); gl_FragColor = vec4(light, max(light.r, max(light.g, light.b)));
    }`));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null; gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const p = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const at = {}; for (const k of ['size', 'outer', 'core', 'bend', 'time', 'seed']) at[k] = gl.getUniformLocation(prog, k);
  const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16) / 255); sheet.addEventListener('webglcontextlost', e => e.preventDefault());
  gl.enable(gl.SCISSOR_TEST);
  return { sheet, gl, paint(cell, r, time, seed, bend) { const y = sheet.height - cell.y - cell.h; gl.viewport(cell.x, y, cell.w, cell.h); gl.scissor(cell.x, y, cell.w, cell.h); gl.uniform2f(at.size, cell.wide, cell.long); gl.uniform3fv(at.outer, rgb(r.outer)); gl.uniform3fv(at.core, rgb(r.core)); gl.uniform3fv(at.bend, bend); gl.uniform1f(at.time, time); gl.uniform1f(at.seed, seed); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
})();
/** Stamp a flame at an engine. nozzle is half the engine's width; the flame points down before the canvas is turned. */
function burn(c, x, y, nozzle, long, cell, r, flip) {
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  if (fire && !fire.gl.isContextLost()) c.drawImage(fire.sheet, cell.x, cell.y, cell.w, cell.h, -cell.wide * nozzle, 0, cell.wide * 2 * nozzle, long);
  else for (const [colour, w, l] of [[r.outer, 1.2, .9], [r.core, .7, .6]]) { const g = c.createLinearGradient(0, 0, 0, long * l); g.addColorStop(0, colour); g.addColorStop(1, colour + '00'); c.fillStyle = g; c.beginPath(); c.moveTo(-nozzle * w, 0); c.quadraticCurveTo(-nozzle * w * 1.3, long * l * .4, 0, long * l); c.quadraticCurveTo(nozzle * w * 1.3, long * l * .4, nozzle * w, 0); c.fill(); }
  c.restore();
}
/** A rocket with its middle at x, y; tall is the hull with its flame. */
function rocket(c, r, x, y, tall, lean, push, time, cell) {
  if (!r.im.complete || !r.im.naturalWidth) return;
  const u = tall / 1500; c.save(); c.imageSmoothingQuality = 'high'; c.translate(x, y); c.rotate(lean); c.translate(-450 * u, -500 * u);
  for (const [i, e] of r.engines.entries()) burn(c, e[0] * u, (e[1] - 8) * u, e[2] * u, reach(e[2]) * u * push, cell, r, i % 2);
  c.drawImage(r.im, 0, 0, 900 * u, 1500 * u); c.restore();
}

let scroll = scrollY, speed = 0, last = performance.now(), shown = -1, at = { x: .5, y: 1.35, tall: .5 }, steer = 0, wish = 0, shift = 0, seat = 0, run = 0, hue = '';
addEventListener('pointermove', e => { wish = e.pointerType === 'mouse' ? clamp(e.clientX / W * 2 - 1, -1, 1) : wish; }, { passive: true });
addEventListener('touchmove', e => { wish = clamp(e.touches[0].clientX / W * 2 - 1, -1, 1); }, { passive: true });

/* A rocket's exhaust: gas leaves the engine the way it points, then falls behind. The flame is bent to follow it. */
let flying = 0, thrust = 0;
/** How far sideways the gas lies a third, two thirds and all the way down the flame. */
function drag(o, x, y, nozzle, long, dt) {
  const out = H * (.62 + flying * .25 + Math.max(0, thrust) * .4), slow = Math.exp(-dt * 2.2), trail = o.trail;
  for (const q of trail) { q[0] += q[3] * dt; q[1] += q[4] * dt; q[3] *= slow; q[2] += dt; }
  trail.unshift([x, y, 0, -Math.sin(o.lean) * out, Math.cos(o.lean) * out]); while (trail.length > 2 && (trail[trail.length - 1][2] > 1.2 || trail.length > 150)) trail.pop();
  const side = [], cos = Math.cos(o.lean), sin = Math.sin(o.lean); let k = 0, was = [0, 0];
  for (const part of [1, 2, 3]) { const want = long * part / 3; for (; k < trail.length; k++) { const dx = trail[k][0] - x, dy = trail[k][1] - y, here = [dx * cos + dy * sin, -dx * sin + dy * cos]; if (here[1] >= want) { const u = (want - was[1]) / (here[1] - was[1] || 1); side.push(mix(was[0], here[0], u)); break; } was = here; } if (side.length < part) side.push(was[0]); }
  return side.map(v => clamp(v / nozzle, -4, 4));
}
/** A rocket under way: it leans into its own turns and drags its own flame. */
function craft(c, r, x, y, tall, slot, push, time, dt, now) {
  if (now - r.seen > 200) { r.trail = []; r.lastX = null; r.lean = 0; } r.seen = now;
  const across = r.lastX === null || still ? 0 : (x - r.lastX) / Math.max(dt, .008) / W; r.lastX = x; r.lean = mix(r.lean, clamp(across * (1 + flying * .7), -.5, .5), 1 - Math.exp(-dt * 6));
  const u = tall / 1500, e = r.engines.reduce((a, b) => b[2] > a[2] ? b : a), ex = (e[0] - 450) * u, ey = (e[1] - 508) * u, cos = Math.cos(r.lean), sin = Math.sin(r.lean);
  if (fire) fire.paint(FLIGHT[slot], r, still ? 1 : time % 600, 3 + slot, still ? [0, 0, 0] : drag(r, x + ex * cos - ey * sin, y + ex * sin + ey * cos, e[2] * u, reach(e[2]) * u * push, dt));
  rocket(c, r, x, y, tall, r.lean, push, time, FLIGHT[slot]);
}

/* The flight is a relay. You leave in the Classic; every few places you catch up with the next rocket, take it over, and the one you were in drops away. */
const RELAY = [['classic', 0], ['s1-titan', 2.5], ['s1-eclipse', 5.5, 1], ['s1-nova', 8.5, 1], ['s1-vanguard', 11.5], ['s1-nova', 14.5, 3], ['s1-avalanche', 17.5, 1], ['s1-stellaris', 20.5]].map(([k, from, look]) => ({ r: by(k, look), from }));
let pilot = lead;

/* Rocks. Small ones pass behind you, and now and then a big blurred one goes by close to the glass. */
const RUBBLE = Array.from({ length: 24 }, (_, i) => ({ i, y: 2, on: false })), CLOSE = [0, 1].map(i => ({ i, y: 2, on: false, wait: 2 + i * 4 }));
function rubble(c, dt, rush, laneX, many) {
  if (!loose[0].naturalWidth) return; const go = (.13 + rush * .32) * dt;
  for (const q of RUBBLE) {
    if (q.on) { q.y += go * (.5 + q.z * 1.5); q.x += q.drift * dt; q.a += q.spin * dt; if (q.y > 1.2 || q.y < -.4) q.on = false; }
    if (!q.on) { if (q.i >= many) continue; q.z = Math.random() ** 1.6; q.kind = Math.random() * (many > 11 ? 8 : 7) | 0; do q.x = Math.random() * 1.1 - .05; while (q.z > .35 && Math.abs(q.x - laneX) < (narrow ? .17 : .1) || !narrow && q.z > .12 && q.x > .02 && q.x < .4); q.y = rush < -.2 ? 1.15 : -.15 - Math.random() * 1.1; q.a = Math.random() * 6; q.spin = (Math.random() - .5) * .7; q.drift = (Math.random() - .5) * .025; q.on = true; continue; }
    const s = H * mix(.022, narrow ? .075 : .1, q.z); c.save(); c.globalAlpha = clamp(flying * 1.6, 0, 1); c.translate(q.x * W - shift * q.z, q.y * H); c.rotate(q.a); c.drawImage(loose[0], q.kind % 4 * 260, (q.kind >> 2) * 260, 260, 260, -s / 2, -s / 2, s, s); c.restore();
  }
}
function closeBy(c, dt, rush) {
  if (!loose[1].naturalWidth) return;
  for (const q of CLOSE) {
    if (!q.on) { if ((q.wait -= dt * (1 + Math.abs(rush) * 2)) > 0 || flying < .6) continue; q.on = true; q.y = -.45; q.x = q.i ? 1.0 + Math.random() * .05 : -.04 - Math.random() * .05; q.size = .3 + Math.random() * .26; q.a = Math.random() * 6; q.kind = Math.random() * 3 | 0; }
    q.y += (.55 + rush * .7) * dt; q.a += dt * .25; if (q.y > 1.5 || q.y < -.6) { q.on = false; q.wait = 3 + Math.random() * 5; continue; }
    const s = q.size * H * (narrow ? .6 : 1); c.save(); c.globalAlpha = flying * .92; c.translate(q.x * W - shift * 2.4, q.y * H); c.rotate(q.a); c.drawImage(loose[1], q.kind * 560, 0, 560, 560, -s / 2, -s / 2, s, s); c.restore();
  }
}
/* What the air is doing: wind on Venus, a flare on Mercury, ice farther out, and the pulsar's beams sweeping the whole sky. */
const GRIT = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random()]);
function weather(c, time, near0) {
  const soft = (x, y, r, colour, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, colour); g.addColorStop(1, colour + '00'.slice(0, 9 - colour.length)); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, W, H); };
  c.save(); c.globalCompositeOperation = 'lighter'; let s;
  if (s = near0(2)) { c.lineCap = 'round'; c.strokeStyle = '#ffc477'; for (const [a, b, z] of GRIT) { const x = ((a + time * (.1 + z * .3)) % 1.3 - .15) * W, y = (b + Math.sin(time * .5 + a * 9) * .01) * H, l = W * (.05 + z * .13); c.globalAlpha = s * (.05 + z * .2); c.lineWidth = .8 + z * 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y + 7 * z, x + l, y + 3 * z); c.stroke(); } }
  if (s = near0(3)) { const beat = .55 + .45 * Math.sin(time * .9) ** 2; soft(W * .98, -H * .08, H * 1.25, '#ffb056', s * beat * .62); soft(W * .98, -H * .08, H * .5, '#fff1cf', s * beat * .7); }
  if (s = near0(16)) soft(W * (narrow ? .5 : LOOK[16].x), H * .42, H * 1.2, '#4d8dff', s * (.26 + .05 * Math.sin(time * 9)));
  for (const [i, colour] of [[7, '#f2e6c4'], [9, '#a9c8ff'], [10, '#d5ecff'], [12, '#bfe0ff'], [5, '#d9c3a4']]) if (s = near0(i)) { c.fillStyle = colour; for (const [a, b, z] of GRIT) { c.globalAlpha = s * (.25 + z * .6) * (.6 + .4 * Math.sin(time * 3 + a * 40)); const r = .6 + z * 1.7; c.beginPath(); c.arc(((a + time * .008 * (z - .5)) % 1) * W, ((b + time * (.05 + z * .16)) % 1) * H, r, 0, 7); c.fill(); } }
  if (s = near0(15)) { const x = (narrow ? .5 : LOOK[15].x) * W, y = (narrow ? .5 : .42) * H - (seat - 15) * -H, long = Math.hypot(W, H) * 1.1; c.translate(x, y); c.rotate(time * .55); for (const way of [1, -1]) { const g = c.createLinearGradient(0, 0, long * way, 0); g.addColorStop(0, '#e8faff'); g.addColorStop(.12, '#8fd8ff99'); g.addColorStop(1, '#4fb0ff00'); c.fillStyle = g; for (const [w, a] of [[.12, .2], [.05, .3], [.014, .7]]) { c.globalAlpha = s * a; c.beginPath(); c.moveTo(0, 0); c.lineTo(long * way, -long * w); c.lineTo(long * way, long * w); c.fill(); } } }
  c.restore();
}

function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; const time = now / 1000;
  const top = scrollY; speed = mix(speed, (top - scroll) / Math.max(dt, .008) / H, 1 - Math.exp(-dt * 9)); scroll = top;
  const rush = still ? 0 : clamp(speed, -5, 5);

  /* Each place waits a while, then gives way quickly to the next. */
  const raw = clamp((top - vTop) / vLen * N, 0, N - .001), step = Math.floor(raw), part = raw - step;
  const now0 = clamp(part < .3 ? step - 1 + ease((part + .3) / .6) : part > .7 ? step + ease((part - .7) / .6) : step, 0, N - 1);
  const place = Math.round(clamp(now0, 0, N - 1)), before = top < vTop - H * .15, after = clamp((top - vTop - vLen) / (H * .7), 0, 1);
  /* What you see follows the scroll a moment behind, so a flick of the wheel is a flight and not a jump. */
  seat = still ? now0 : mix(seat, now0, 1 - Math.exp(-dt * 6)); run = still ? raw : mix(run, raw, 1 - Math.exp(-dt * 3.6));
  fetchNear(place);
  const home = clamp((top - jTop + H * .8) / (H * .6), 0, 1), leak = (raw - .5 - now0) * .1, breathe = still ? 0 : Math.sin(time * .23); if (home > 0) fetchOne(21);
  bodies.forEach((im, i) => {
    if (!im) return; const d = i - seat - leak, l = LOOK[i];
    if (Math.abs(i - seat) >= 1.02 || after >= 1) { if (im.style.visibility !== 'hidden') im.style.visibility = 'hidden'; return; }
    /* It comes down from above the screen, passes, and goes out below. Solid the whole way. */
    const X = narrow ? .5 + (l.x - .7) * .9 : l.x, Y = l.y + (narrow ? .1 : 0), tall = (im.tall || W) / GROWN(i); let x = X * W + steer * -26, y = Y * H + breathe * H * .012, s = 1.04 - d * .08;
    y -= d > 0 ? d * (Y * H + tall * .56) : d * (H - Y * H + tall * .56);
    if (i === 0) { const low = 1 - ease(clamp((top - vTop * .25) / (vTop * .95), 0, 1)); y += low * H * (narrow ? .5 : .8); s *= 1 + low * (narrow ? .4 : .42); x += low * (.5 - X) * W; }
    const turn = (l.turn || 0) + (l.spin && !still ? time * 31.5 : 0) + d * (l.turn ? 14 : 5);
    im.style.visibility = 'visible'; im.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${turn.toFixed(2)}deg) scale(${(s / GROWN(i)).toFixed(4)})`;
  });
  backs.forEach((im, i) => {
    if (!im) return; const d = i - seat - leak, last = i === 21 && home > 0, o = last ? home * .9 : clamp(1.5 - Math.abs(i - seat) * 1.6, 0, 1) * (1 - after) * (i === 21 ? .7 : 1);
    if (o <= 0) { if (im.style.visibility !== 'hidden') im.style.visibility = 'hidden'; return; }
    im.style.visibility = 'visible'; im.style.opacity = o.toFixed(3);
    im.style.transform = last ? `translate3d(${(steer * -14 - (narrow ? 0 : W * .06)).toFixed(1)}px,${(-.2 * H).toFixed(1)}px,0) scale(1.3)` : LOOK[i].back === 'wall' ? `translate3d(${(steer * -20).toFixed(1)}px,${(-d * H * 1.2).toFixed(1)}px,0) scaleY(${(1.15 + breathe * .1).toFixed(3)})` : `translate3d(${(steer * -20).toFixed(1)}px,${(-d * H * .11 + breathe * 8).toFixed(1)}px,0) scale(${(1.06 + breathe * .012).toFixed(4)})`;
  });
  const here = i => clamp(1.25 - Math.abs(seat - i) * 1.9, 0, 1) * (before ? 0 : 1 - after);
  for (const [id, i, src] of [['aurora', 8, 'aurora.webp'], ['dust', 4, 'dust.webp']]) { const im = $(id), s = here(i); if (Math.abs(seat - i) < 3 && !im.getAttribute('src')) im.src = FOLDER + src; im.style.opacity = s.toFixed(3); if (s > 0) im.style.transform = i === 8 ? `translate3d(0,${(((still ? .5 : time * .085) % 1 * 1.9 - .75) * H).toFixed(1)}px,0)` : `translate3d(${(still ? -12 : -12.5 + Math.sin(time * .16) * 12).toFixed(2)}%,0,0)`; }
  /* The colour of the sky, all of it. */
  const a0 = LOOK[Math.floor(seat)].sky, b0 = LOOK[Math.min(N - 1, Math.ceil(seat))].sky, f0 = seat % 1, tone = [1, 3, 5].map(k => Math.round(mix(parseInt(a0.slice(k, k + 2), 16), parseInt(b0.slice(k, k + 2), 16), f0) / 2) * 2).join(' ');
  if (tone !== hue) { hue = tone; $('tint').style.background = `radial-gradient(ellipse 120% 105% at 62% 34%, rgb(${tone} / .72), rgb(${tone} / .36) 52%, rgb(${tone} / .15))`; } $('tint').style.opacity = (before ? .3 : mix(.95, .16, after)).toFixed(3);
  if (place !== shown) { shown = place; $('count').textContent = `${place + 1} of ${N}`; $('name').textContent = PLACES[place][0]; $('line').textContent = PLACES[place][1]; dots.forEach((a, i) => { a.className = i === place ? 'now' : i < place ? 'been' : ''; }); }
  $('card').style.opacity = before ? 0 : 1 - clamp(Math.abs(now0 - place) * 3.2 - .25, 0, 1);
  $('rail').classList.toggle('on', top > vTop - H * .3 && top < vTop + vLen + H * .2);

  /* Stars, drawn out into streaks when you move fast. */
  const c = stars.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = 'round';
  shift = steer * 22;
  for (const s of field) {
    s.y += ((still ? 0 : .018 + flying * .075) + rush * .16) * s.z * dt * (1 + s.z); s.y -= Math.floor(s.y);
    const x = s.x * W - shift * s.z, y = s.y * H, l = (Math.abs(rush) + flying * .35) * s.z * 26;
    c.globalAlpha = clamp(s.z * (.65 + .35 * Math.sin(time * 1.4 + s.t)), .1, 1); c.strokeStyle = '#dff1ff'; c.lineWidth = .5 + s.z * 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - Math.sign(rush || 1) * l - .01); c.stroke();
  }

  /* The rocket: over Earth, up through the places, away; and back for the last page. */
  const inJoin = top > jTop - H * .55, mid = after > .02 && !inJoin;
  const goal = inJoin ? narrow ? { x: .5, y: Math.min(.19, (headTop - top) / H - .145), tall: .19 } : { x: .5, y: .21, tall: .36 } : mid ? { x: narrow ? .5 : .66, y: -.6, tall: .24 } : before ? { x: .5, y: narrow ? .55 : .6, tall: narrow ? .36 : .5 } : { x: narrow ? .5 : .67, y: narrow ? .7 : .68, tall: narrow ? .19 : .235 };
  if (inJoin && at.y < -.4 && speed >= 0) { at.y = 1.3; at.x = .5; }
  /* Through the places it corkscrews: out to one side of each, across in front of the next gap, back behind the one after. It climbs when you hurry. */
  const inside = !before && !inJoin && !mid; flying = still ? 0 : mix(flying, inside ? 1 : 0, 1 - Math.exp(-dt * 3)); thrust = mix(thrust, rush, 1 - Math.exp(-dt * 4));
  if (inside && !still) {
    const turn = (raw - .5) * Math.PI, side = Math.cos(turn), near0 = Math.sin(turn), wide = ease(clamp(raw / 1.1, 0, 1)), reach = (side > 0 ? (narrow ? .21 : .2) : (narrow ? .21 : .07)) * (.8 + .2 * Math.sin(step * 2.3));
    goal.x += side * reach * wide; goal.y += (-.06 * near0 + .055 * Math.sin(raw * 1.7)) * wide; goal.tall *= 1 + .16 * near0 * wide;
  }
  const pull = still ? 1 : 1 - Math.exp(-dt * (mid ? 1.6 : inside ? 4.2 : 2.6)); for (const k of ['x', 'y', 'tall']) at[k] = mix(at[k], goal[k], pull);
  steer = still ? 0 : mix(steer, wish, 1 - Math.exp(-dt * 3.4));
  if (top > vTop + vLen) WINGS.forEach(w => fetchRocket(w[0]));
  const p = ship.getContext('2d'); p.setTransform(dpr, 0, 0, dpr, 0, 0); p.clearRect(0, 0, W, H);
  if (flying > .01 && !still) { weather(p, time, here); rubble(p, dt, rush, at.x, inside ? LOOK[place].rocks * (narrow ? .7 : 1) : 0); }
  const roam = flying * (narrow ? .06 : .05);
  const px = (at.x + roam * (Math.sin(time * .83) + .4 * Math.sin(time * 1.9 + 1))) * W + steer * Math.min(W * .16, 190), py = (at.y + flying * (.022 * Math.sin(time * 1.21 + 2) - clamp(thrust * .035, -.07, .1))) * H + (still ? 0 : Math.sin(time * 1.3) * 5), tall = at.tall * H;
  /* Whose turn is it? */
  let k = 0; while (k + 1 < RELAY.length && run >= RELAY[k + 1].from) k++;
  if (inJoin || before) pilot = lead; else if (!mid || at.y > -.4 && pilot !== lead) pilot = RELAY[k].r;
  const next = RELAY[k + 1], far = inside && !still, push = 1 + flying * .22 + clamp(Math.abs(rush) * .25, 0, .7); for (const q of [RELAY[k + 1], RELAY[k + 2]]) if (q && run > q.from - 4) fetchRocket(q.r);
  if (at.y > -.5) {
    if (inJoin && fire) WINGS.forEach(([r], i) => fire.paint(PARKED[i], r, still ? 1 : time % 600, i * 1.7, [0, 0, 0]));
    if (inJoin) wings(p, px, at.y * H, tall, lead.lean, time, .5);
    let ox = 0, oy = 0, size = 1; const now1 = RELAY[k], took = clamp((run - now1.from) / .8, 0, 1), way = k % 2 ? 1 : -1, beside = narrow ? .17 : .085;
    if (far && k && took < 1) {
      /* Just swapped: the new one settles into the lane, the old one falls behind. */
      const e = ease(took); ox = (clamp(px + way * beside * W, W * .13, W * .87) - px) * (1 - e); oy = -.13 * H * (1 - e); size = mix(.94, 1, e);
      const gone = took ** 1.6; craft(p, RELAY[k - 1].r, px - way * W * .16 * gone, py + H * 1.05 * gone, tall, 1, push * mix(1, .45, took), time, dt, now);
    } else if (far && next && run > next.from - 1.5) {
      /* Someone ahead: you're closing in. */
      const e = 1 - (1 - clamp((run - next.from + 1.5) / 1.5, 0, 1)) ** 1.7, w2 = -way; craft(p, next.r, clamp(px + w2 * W * mix(.03, beside, e), W * .13, W * .87), py - H * mix(1.0, .13, e), tall * mix(.6, .94, e), 1, push * mix(1.25, .9, e), time + 5, dt, now);
    }
    craft(p, pilot, px + ox, py + oy, tall * size, 0, push * (far && took < 1 && k ? 1 + .5 * Math.sin(took * Math.PI) : 1), time, dt, now);
  }
  if (flying > .01 && !still) closeBy(p, dt, rush);
  const cta = $('cta'), big = top < H * .7 || top > jTop - H * .4; cta.style.opacity = big ? 0 : 1; cta.style.visibility = big ? 'hidden' : 'visible';
  $('maker').style.opacity = clamp(1 - (top - H * .3) / (H * .3), 0, 1); $('maker').style.pointerEvents = top > H * .6 ? 'none' : '';

  if (near(flame)) {
    const f = flame.getContext('2d'), box = flame.getBoundingClientRect(); f.setTransform(dpr, 0, 0, dpr, 0, 0); f.clearRect(0, 0, box.width, box.height);
    parked.forEach(([im, r], n) => {
      if (!im.naturalWidth) return; r = r || shownBig; if (fire) fire.paint(PARKED[n], r, still ? 1 : time % 600, n * 1.7, [0, 0, 0]);
      const b = im.getBoundingClientRect(), u = b.width / 900; r.engines.forEach((e, i) => burn(f, b.left - box.left + e[0] * u, b.top - box.top + (e[1] - 8) * u, e[2] * u * (r.key === 'classic' ? .84 : 1), Math.min(reach(e[2]), 1270 - e[1]) * u, PARKED[n], r, i % 2));
    });
  }
  if (near(deck)) deal(dt);
  if (near($('play'))) { land(time, dt); badges.forEach(badge); }
  if (near(orbit)) spin(time, dt);
  if (near(map)) drawMap(time, dt);
  if (near(ride)) openRide();
  requestAnimationFrame(frame);
}
/* Pick a rocket and it comes up off its place in the row and fills the big spot. Its five skins stand under it: pick one and the rocket is painted over from the nose down. */
const choices = [...document.querySelectorAll('#lineup .season button')], big = $('bigone'), over = $('bigover'), sweep = $('sweep'), skins = $('skins');
let shownBig = lead, touchedSkins = -1e9, painting = 0;
const parked = [...choices.map(b => [b.querySelector('img'), by(b.querySelector('img').dataset.key)]), [big, null]];
const looksOf = key => ROCKETS.find(r => r[0] === key)[1];
const markSkin = look => [...skins.children].forEach((b, i) => b.setAttribute('aria-pressed', i === look));
function hangSkins(key) {
  skins.replaceChildren(...looksOf(key).map(([name, tint], i) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--k', tint); b.innerHTML = `<img src="${FOLDER}${key}-${i}-s.webp?v=8" alt=""><span>${name}</span>`; b.onclick = () => { touchedSkins = performance.now(); wear(i, true); }; return b; }));
  markSkin(0);
}
async function wear(look, byHand) {
  /* Only the Classic's Original is free. Its other skins are bought like everyone else's. */
  const say = $('bigname'), line = shownBig.key === 'classic' && look ? 'Unlock with crystals' : choices.find(b => b.getAttribute('aria-pressed') === 'true').dataset.tier;
  const r = by(shownBig.key, look), mine = ++painting; if (r === shownBig) return; markSkin(look); say.setAttribute('aria-live', byHand ? 'polite' : 'off'); if (say.children[1].textContent !== line) say.children[1].textContent = line;
  over.src = hullFile(r); try { await over.decode(); } catch { return; } if (mine !== painting) return;
  const done = () => { big.src = over.src; over.style.visibility = 'hidden'; shownBig = r; };
  if (still) return done();
  over.style.visibility = 'visible'; sweep.style.setProperty('--k', r.outer);
  const how = { duration: 900, easing: 'cubic-bezier(.45,.05,.4,1)' };
  sweep.animate([{ top: '0%', opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .8 }, { top: '80%', opacity: 0 }], how);
  big.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(80% 0 0 0)' }], how);
  const a = over.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 20% 0)' }], how); setTimeout(() => { if (mine === painting) shownBig = r; }, 760);
  a.onfinish = () => { if (mine === painting) done(); };
}
function pick(b) {
  const small = b.querySelector('img'); if (b.getAttribute('aria-pressed') === 'true') return;
  choices.forEach(o => o.setAttribute('aria-pressed', o === b)); painting++; over.style.visibility = 'hidden'; shownBig = by(small.dataset.key); big.src = small.currentSrc || small.src; hangSkins(small.dataset.key); touchedSkins = performance.now() - 2500;
  const say = $('bigname'); say.style.setProperty('--c', getComputedStyle(b).getPropertyValue('--c')); say.children[0].textContent = b.dataset.name; say.children[1].textContent = b.dataset.tier;
  if (still) return; big.getAnimations().forEach(a => a.cancel());
  const from = small.getBoundingClientRect(), to = big.getBoundingClientRect();
  big.animate([{ transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${from.width / to.width})` }, { transform: 'scale(1.05)', offset: .7 }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.3,.8,.3,1)' });
  for (const [el, late] of [[say, 300], ...[...skins.children].map((o, i) => [o, 380 + i * 60])]) el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: late, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
  if (narrow) { const r = $('lineup').getBoundingClientRect(); if (r.top < 0) scrollBy({ top: r.top - 90, behavior: 'smooth' }); }
}
choices.forEach(b => { b.onclick = () => pick(b); });
hangSkins('classic');
/* Left alone, it goes through its skins by itself. */
if (!still) setInterval(() => { const r = big.getBoundingClientRect(); if (r.top < H * .8 && r.bottom > H * .3 && performance.now() - touchedSkins > 7000) wear((shownBig.look + 1) % 5); }, 2600);
const near = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < H; };

/* The two phones fly in while you watch: the first tumbles in from the left, the second sweeps past close to you and swings in behind it. Then they hang there and sway. */
const [far1, near1] = $('phones').children, arrive = t => 1 - (1 - t) ** 3, settle = t => { const c1 = 1.25, u = t - 1; return 1 + (c1 + 1) * u ** 3 + c1 * u * u; }; let came = 0;
function land(time, dt) {
  const play = $('play'), b = play.getBoundingClientRect(), p = narrow ? clamp((H * .74 - $('phones').getBoundingClientRect().top) / (H * .5), 0, 1) : clamp((H * .32 - b.top) / (H * .32 + (b.height - H) * .72), 0, 1);
  came = still ? 1 : mix(came, p, 1 - Math.exp(-dt * 7)); const a = clamp(came / .66, 0, 1), c = clamp((came - .3) / .7, 0, 1), A = settle(a), C = settle(c), swing = still ? 0 : arrive(came), sway = Math.sin(time * .7) * swing, bob = Math.sin(time * .9 + 1) * swing, look = steer * 7 * swing;
  far1.style.transform = `translate3d(${mix(-150, -3, A).toFixed(2)}%,${(mix(70, -5, A) + Math.sin(a * Math.PI) * (narrow ? -8 : -34) + bob * .9).toFixed(2)}%,0) rotateX(${mix(38, 0, A).toFixed(2)}deg) rotateY(${(mix(-200, 11, arrive(a)) + sway * 3 + look).toFixed(2)}deg) rotateZ(${mix(-52, 0, A).toFixed(2)}deg) scale(${mix(.42, .9, A).toFixed(3)})`;
  near1.style.transform = `translate3d(${(mix(190, 0, C) - Math.sin(c * Math.PI) * 26).toFixed(2)}%,${(mix(105, 3, C) - bob).toFixed(2)}%,0) rotateX(${mix(-30, 0, C).toFixed(2)}deg) rotateY(${(mix(150, -9, arrive(c)) - sway * 3 + look).toFixed(2)}deg) rotateZ(${mix(46, 0, C).toFixed(2)}deg) scale(${mix(1.75, 1, C).toFixed(3)})`;
  far1.style.opacity = clamp(a * 7, 0, 1); near1.style.opacity = clamp(c * 7, 0, 1);
}
/* Each film uses three power-ups. When one goes off, its name lands on the phone. */
const USES = [[[.73, 2, 'Burns through every loose rock ahead'], [3.1, 0, 'Five seconds where nothing can hurt you'], [9.13, 10, 'Breaks the rocks around you to bits']], [[.73, 7, 'Chases down the nearest rock'], [3.5, 15, 'A pulsar’s beam, straight down your lane'], [9.5, 14, 'A flash that boils small rocks away']]];
const badges = [far1, near1].map((f, i) => ({ film: f.querySelector('video'), tag: f.querySelector('figcaption'), uses: USES[i], on: -2 }));
function badge(b) {
  let k = -1; b.uses.forEach((u, i) => { if (b.film.currentTime >= u[0]) k = i; }); if (still) k = 0; if (k === b.on) return; b.on = k; if (k < 0) { b.tag.className = ''; return; }
  const [, n, line] = b.uses[k]; b.tag.style.setProperty('--c', POWERS[n][3]); b.tag.innerHTML = `<img src="${FOLDER}p${n}.webp" alt=""><span><b>${POWERS[n][0]}</b>${line}</span>`; b.tag.className = 'on';
  if (!still) b.tag.animate([{ transform: 'translate(-50%,24px) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-6px) scale(1.07)', opacity: 1, offset: .6 }, { transform: 'translate(-50%,0)' }], { duration: 520, easing: 'ease-out' });
}

/* The game's screens, dealt out like cards around the one you're looking at. */
const cards = [...deck.children], K = cards.length; let front = 0, pos = 0, grip = null, taken = false, dealt = 0;
deck.classList.add('dealt');
const around = d => { d = ((d % K) + K) % K; return d > K / 2 ? d - K : d; };
function turn(i) {
  front = ((i % K) + K) % K; dealt = 0; const said = $('said'), [name, line] = said.children;
  said.setAttribute('aria-live', taken ? 'polite' : 'off'); name.textContent = cards[front].dataset.name; line.textContent = cards[front].querySelector('figcaption').textContent;
  if (!still) said.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
}
$('before').onclick = () => { taken = true; turn(front - 1); }; $('after').onclick = () => { taken = true; turn(front + 1); };
function deal(dt) {
  if (!grip) { pos += around(front - pos) * (still ? 1 : 1 - Math.exp(-dt * 6)); if (!taken && !still && !$('screens').matches(':hover,:focus-within') && (dealt += dt) > 4) turn(front + 1); }
  const wide = cards[0].offsetWidth, first = narrow ? .8 : .96, rest = narrow ? .5 : .66;
  cards.forEach((f, i) => {
    const d = around(i - pos), far = Math.abs(d), x = Math.sign(d) * wide * (Math.min(far, 1) * first + Math.max(0, far - 1) * rest), s = 1 - Math.min(far, 3) * .13;
    f.style.transform = `translate3d(${x.toFixed(1)}px,0,0) rotateY(${(-clamp(d, -1, 1) * 22).toFixed(2)}deg) scale(${s.toFixed(3)})`;
    f.style.filter = far < .06 ? 'none' : `blur(${(Math.min(far, 1) * 3.5 + Math.max(0, far - 1) * 2.5).toFixed(1)}px)`;
    f.style.zIndex = 10 - Math.round(far * 2); f.style.opacity = clamp(3.6 - far, 0, 1).toFixed(2); f.style.setProperty('--dim', (Math.min(far, 1) * .28 + Math.max(0, far - 1) * .16).toFixed(3));
  });
}
deck.addEventListener('pointerdown', e => { grip = { x: e.clientX, pos, moved: 0 }; deck.setPointerCapture(e.pointerId); });
deck.addEventListener('pointermove', e => { if (!grip) return; grip.moved = e.clientX - grip.x; pos = grip.pos - grip.moved / (cards[0].offsetWidth * .9); });
const letGo = e => {
  if (!grip) return; const moved = grip.moved, from = Math.round(grip.pos); grip = null; if (e.type === 'pointercancel') return; taken = true;
  if (Math.abs(moved) < 8) { const box = deck.getBoundingClientRect(), off = e.clientX - box.left - box.width / 2, half = cards[0].offsetWidth / 2; turn(front + (off > half ? 1 : off < -half ? -1 : 0)); }
  else turn(Math.abs(moved) > 40 && Math.round(pos) === from ? from - Math.sign(moved) : Math.round(pos));
};
deck.addEventListener('pointerup', letGo); deck.addEventListener('pointercancel', letGo);
turn(0);

/* The sky: every constellation where it is. Touch one and all of it lights up for three seconds, its stars flickering; left alone, one lights up star by star. */
const GLOW = 3, lit = SKY.map(() => 0), touchedTill = SKY.map(() => 0); let chosen = 0, until = 0, hand = null, path = [], quiet = 0, drift = 5.0;
const touchSky = e => { const r = map.getBoundingClientRect(), to = [e.clientX - r.left, e.clientY - r.top], n = hand ? Math.min(24, Math.ceil(Math.hypot(to[0] - hand[0], to[1] - hand[1]) / 14)) : 1; for (let k = 1; k <= n; k++) path.push(hand ? [mix(hand[0], to[0], k / n), mix(hand[1], to[1], k / n)] : to); hand = to; if (e.pointerType !== 'mouse') hand = e.type === 'pointerdown' ? null : to; };
$('night').addEventListener('pointermove', touchSky); $('night').addEventListener('pointerdown', touchSky);
for (const k of ['pointerleave', 'pointerup', 'pointercancel']) $('night').addEventListener(k, e => { if (k === 'pointerleave' || e.pointerType !== 'mouse') hand = null; });
addEventListener('scroll', () => { hand = null; }, { passive: true });
/** How far a point is from a line between two stars. */
const gap = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], u = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(p[0] - a[0] - x * u, p[1] - a[1] - y * u); };
const chance = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
function drawMap(time, dt) {
  const c = map.getContext('2d'), w = map.width / dpr, h = map.height / dpr, tall = h * .92, round = tall * 2.05;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); if (!still) drift += dt * .035;
  const X = ra => { let x = (drift - ra) / 24 * round; return ((x % round) + round) % round; }, Y = dec => h * .5 - dec / 180 * tall * 1.12;
  const middle = [narrow ? w * .5 : w * .66, h * .4], reach = narrow ? 34 : 26; let best = 1e9, nearest = chosen, hit = -1, hitAt = reach;
  if (hand) path.push(hand); if (path.length) quiet = time + GLOW + 1; const idle = time > quiet;
  SKY.forEach((k, i) => {
    const x0 = X(k[2][0][0]), pts = k[2].map(s => { let d = -(s[0] - k[2][0][0]); d = ((d + 36) % 24) - 12; return [x0 + d / 24 * round, Y(s[1]), s[2]]; });
    for (const off of [-round, 0, round]) {
      const q = pts.map(p => [p[0] + off, p[1], p[2]]); let cx = 0, cy = 0; for (const p of q) { cx += p[0] / q.length; cy += p[1] / q.length; }
      if (cx < -260 || cx > w + 260) continue;
      const dist = Math.hypot(cx - middle[0], cy - middle[1]); if (dist < best && k[2].length > 3) { best = dist; nearest = i; }
      for (const p of path) for (const [a, b] of k[3]) { const d = gap(p, q[a], q[b]); if (d < reach) { touchedTill[i] = time + GLOW; if (d < hitAt || p === path[path.length - 1]) { hitAt = d; hit = i; } } }
      const g = lit[i], n = g * (q.length + 1), hot = time < touchedTill[i] || !idle && g > 0 ? g : 0;
      c.lineWidth = 1; c.strokeStyle = '#7fa3b8'; c.globalAlpha = .42; c.beginPath(); for (const [a, b] of k[3]) { c.moveTo(q[a][0], q[a][1]); c.lineTo(q[b][0], q[b][1]); } c.stroke();
      if (g > .01) for (const [colour, wide, much] of hot ? [['#ffb82e', 8, .13], ['#ffd65c', 1.8, .7]] : [['#ffd65c', 1.6, .75]]) { c.strokeStyle = colour; c.lineWidth = wide; for (const [a, b] of k[3]) { const o = clamp(n - Math.max(a, b), 0, 1) * much; if (o <= 0) continue; c.globalAlpha = o; c.beginPath(); c.moveTo(q[a][0], q[a][1]); c.lineTo(q[b][0], q[b][1]); c.stroke(); } }
      q.forEach((p, s) => {
        const on = clamp(n - s, 0, 1), r = clamp(2.7 - p[2] * .38, .8, 3), own = chance(i * 31 + s), wave = Math.sin(time * (6 + own * 5) + own * 40) * .6 + Math.sin(time * (13 + own * 9) + own * 90) * .4, flick = still ? 1 : 1 - (.5 - .5 * wave) * (hot ? .95 : .5);
        c.globalAlpha = mix(.55, mix(.45, 1, flick), on); c.fillStyle = on > .5 ? '#fff6d6' : '#b9cedb'; c.beginPath(); c.arc(p[0], p[1], r * (1 + on * (hot ? .1 + 1.5 * flick : .5)), 0, 7); c.fill();
        if (on > .02) { const R = r * (hot ? 4 + 13 * flick : 6 + 4 * flick), gl = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], R); gl.addColorStop(0, hot ? '#fff3c4' : '#ffcf4acc'); gl.addColorStop(.3, hot ? '#ffc23d80' : '#ffb82e40'); gl.addColorStop(1, '#ffb82e00'); c.globalAlpha = on * flick; c.fillStyle = gl; c.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R); }
      });
    }
    const warm = time < touchedTill[i], own = idle && i === chosen;
    lit[i] = still ? +(warm || own) : clamp(lit[i] + dt * (warm ? 4 : own ? .85 : -1.4), 0, 1);
  });
  c.globalAlpha = 1; path = [];
  if (hit >= 0) chosen = hit; else if (idle && nearest !== chosen && time > until) { chosen = nearest; until = time + 3.2; }
  if (drawMap.said !== chosen) { drawMap.said = chosen; $('found').innerHTML = ''; const b = document.createElement('b'); b.textContent = SKY[chosen][0]; const f = document.createElement('p'); f.textContent = SKY[chosen][4]; $('found').append(b, SKY[chosen][1], f); }
}

/* A finished constellation can be flown through. The film opens out of the middle of the sky as you scroll, and says what you are passing. */
const ride = $('ride'), through = $('through'), passing = $('passing'), SEEN = [[0, 9.6, 'Betelgeuse', 'Put it where the Sun is and it would swallow Mars'], [10.2, 99, 'The Orion Nebula', 'New stars are being born in there']];
const filmFor = () => { const f = FOLDER + (narrow ? 'ride-tall' : 'ride-wide'); if (through.dataset.is !== f) { through.dataset.is = f; through.poster = f + '.jpg?v=1'; through.src = f + '.mp4?v=1'; } };
function openRide() {
  const b = ride.getBoundingClientRect(), open = still ? 1 : ease(clamp((H * .8 - b.top) / (H * 1.1), 0, 1)); filmFor();
  through.style.clipPath = open > .995 ? 'none' : `circle(${(6 + open * 70).toFixed(2)}vmax at 50% 50%)`; through.style.transform = `scale(${mix(1.25, 1, open).toFixed(4)})`; through.style.opacity = clamp(open * 5, 0, 1); ride.style.setProperty('--open', clamp((open - .6) / .4, 0, 1).toFixed(3));
  const now = SEEN.findIndex(s => through.currentTime >= s[0] && through.currentTime < s[1]); if (now === openRide.was) return; openRide.was = now; passing.classList.toggle('on', now >= 0); if (now >= 0) { passing.children[0].textContent = SEEN[now][2]; passing.children[1].textContent = SEEN[now][3]; }
}

/* The power-ups, in two rings around the one you picked. They fly out of the middle as you arrive, circle slowly, and the one you're holding feeds its light into the centre. */
const orbit = $('orbit'); let circle = 0, burst = 9, resting = false;
orbit.addEventListener('pointerenter', e => { resting = e.pointerType === 'mouse'; }); orbit.addEventListener('pointerleave', () => { resting = false; });
let pace = 1;
function spin(time, dt) {
  const b = orbit.getBoundingClientRect(), size = b.width, e = still ? 1 : 1 - (1 - clamp((H - b.top) / (Math.min(size, H) * .95), 0, 1)) ** 2.2;
  pace = mix(pace, resting ? 0 : 1, 1 - Math.exp(-dt * 5)); if (!still) circle += dt * .055 * pace; burst += dt;
  const spots = balls.map((o, i) => {
    const a = i / 23 * Math.PI * 2 - Math.PI / 2 + circle - (1 - e) * 2.4, r = ((i % 2 ? .365 : .435) + (still ? 0 : Math.sin(time * 1.15 + i * 2.4) * .009)) * size * e;
    const at = [Math.cos(a) * r, Math.sin(a) * r]; o.style.translate = `${at[0].toFixed(1)}px ${at[1].toFixed(1)}px`; o.style.opacity = clamp(e * 1.6 - .2, 0, 1).toFixed(2); return at;
  });
  const c = halo.getContext('2d'), mid = size / 2; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, size, size); c.save(); c.translate(mid, mid);
  c.strokeStyle = '#7fa3b8'; c.lineWidth = 1; for (const r of [.365, .435]) { c.globalAlpha = .13 * e; c.beginPath(); c.arc(0, 0, r * size * e, 0, 7); c.stroke(); }
  const [x, y] = spots[held], tint = POWERS[held][3]; c.globalCompositeOperation = 'lighter';
  if (!still) {
    const im = $('pimg').getBoundingClientRect(), to = [im.left + im.width / 2 - b.left - mid, im.top + im.height / 2 - b.top - mid], dx = to[0] - x, dy = to[1] - y, len = Math.hypot(dx, dy) || 1;
    for (let k = 0; k < 26; k++) {
      const run = time * .42 + k / 26, u = run % 1, seed = k + Math.floor(run) * 31, bend = Math.sin(u * Math.PI) * (chance(seed) - .5) * size * .2, px = x + dx * u - dy / len * bend, py = y + dy * u + dx / len * bend, R = size * (.0018 + chance(seed + 9) * .0026);
      const g = c.createRadialGradient(px, py, 0, px, py, R * 4); g.addColorStop(0, '#ffffff'); g.addColorStop(.22, tint); g.addColorStop(1, tint + '00'); c.globalAlpha = Math.sin(u * Math.PI) ** .7 * e * clamp(burst * 3, 0, 1) * .85; c.fillStyle = g; c.fillRect(px - R * 4, py - R * 4, R * 8, R * 8);
    }
    for (const late of [0, .22]) { const u = (burst - late) / 1.1; if (u <= 0 || u >= 1) continue; c.strokeStyle = tint; c.lineWidth = size * .008 * (1 - u); c.globalAlpha = (1 - u) ** 1.5 * .9; c.beginPath(); c.arc(0, 0, size * mix(.08, .34, 1 - (1 - u) ** 2.5), 0, 7); c.stroke(); }
  }
  c.restore();
}
let held = 0, touched = 0;
function hold(i) {
  if (i !== held) { burst = 0; if (!still) { $('pimg').animate([{ transform: 'scale(.3) rotate(-50deg)', opacity: 0 }, { transform: 'scale(1.14) rotate(5deg)', opacity: 1, offset: .55 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' }); for (const [k, el] of ['pname', 'pline', 'pfrom'].entries()) $(el).animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 70 + k * 60, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); } }
  held = i; const p = POWERS[i]; $('powers').style.setProperty('--c', p[3]); $('pimg').src = `/assets/games/space-voyage/p${i}.webp`; $('pname').textContent = p[0]; $('pline').textContent = p[2]; $('pfrom').textContent = 'From ' + ({ 'Moon': 'the Moon', 'Asteroid Belt': 'the Asteroid Belt', 'Kuiper Belt': 'the Kuiper Belt', 'Heliopause': 'the Heliopause', 'Oort Cloud': 'the Oort Cloud', 'Orion Spur': 'the Orion Spur', 'Orion Nebula': 'the Orion Nebula', 'Pulsar Corridor': 'the Pulsar Corridor', 'Neutron Star': 'a neutron star', 'Supernova Remnant': 'a supernova', 'Perseus Arm': 'the Perseus Arm', 'Stellar Black Hole': 'a black hole', 'Galactic Halo': 'the Galactic Halo', 'Intergalactic Void': 'the Intergalactic Void' }[p[1]] || p[1]);
  balls.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
const balls = POWERS.map((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', p[0]); b.style.setProperty('--k', p[3]); b.innerHTML = `<img src="/assets/games/space-voyage/p${i}.webp" alt="" loading="lazy">`; b.onclick = () => { touched = performance.now(); hold(i); }; b.onpointerenter = e => { if (e.pointerType === 'mouse') b.onclick(); }; orbit.append(b); return b; });
hold(0);
if (!still) setInterval(() => { if (near($('orbit')) && performance.now() - touched > 7000) hold((held + 1) % 23); }, 2600);

/* One true thing at a time, from the places and the constellations. */
const FACTS = [[7, 'A six-sided jet stream spins around Saturn’s north pole.'], [16, 'A neutron star packs more than the Sun’s mass into a ball about 20 km wide.'], [2, 'The surface of Venus is hot enough to melt lead.'], [17, 'For a few weeks, a supernova can outshine its entire galaxy.'], [1, 'The Moon has quakes too, and some shake for many minutes.'], [21, 'The Milky Way is pulling a smaller galaxy apart right now.'],
  [15, 'The fastest known pulsar spins 716 times a second.'], [14, 'Our Sun probably formed in a crowded nursery much like the Orion Nebula.'], [4, 'A day on Mars is called a sol. It’s about 40 minutes longer than ours.'], [9, 'Neptune’s moon Triton has geysers that shoot out nitrogen gas.'], [19, 'A black hole ten times the Sun’s mass would be only about 60 km across.'], [8, 'The moons of Uranus are named after characters from Shakespeare and Alexander Pope.']]; let told = 0;
function tell() { const [i, fact] = FACTS[told], im = $('factpic'), l = LOOK[i]; $('bigfact').textContent = fact; im.className = l.back ? 'whole-sky' : ''; l.back ? back(im, l.back) : body(im, i, Math.min(H * 1.04, W * .7)); }
$('another').onclick = () => { const s = $('learn'); s.classList.add('out'); setTimeout(() => { told = (told + 1) % FACTS.length; tell(); s.classList.remove('out'); }, still ? 0 : 320); };
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { tell(); o.disconnect(); } }, { rootMargin: '600px' }).observe($('learn')); $('bigfact').textContent = FACTS[0][1];

/* Films play only while they are on screen. */
const films = new IntersectionObserver(es => es.forEach(e => { if (still) return; e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }), { rootMargin: '150px' });
document.querySelectorAll('video').forEach(v => films.observe(v));
addEventListener('resize', measure); addEventListener('load', measure); measure(); at.y = still ? .6 : 1.35; requestAnimationFrame(frame);
})();
