(() => {
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const TINTS = ['#1c4fa055','#7d8a9640','#c98a3440','#d9682a40','#b8492a45','#8a6a4a38','#b9804a45','#c9a46a45','#2fbf8f45','#2f62e045','#5a86a838','#d8793a40','#5f8fc038','#3c6ac845','#b0488a50','#6a5cff48','#4f9bff45','#d8506048','#3f78ff40','#ff9a4a38','#ffae4a40','#7f9ad038','#7a4ad045'];
const N = PLACES.length, voyage = $('voyage'), hero = $('hero'), join = $('join');
let W = innerWidth, H = innerHeight, narrow = W <= 760, dpr = Math.min(2, devicePixelRatio || 1);

/* The places: one picture each, fetched as you get near it. */
/* Two are shown enlarged (Earth at the start, Andromeda at the end), so they're laid out that big: the browser
   draws a picture at its laid-out size and stretches it from there. */
const GROWN = { 0: 1.95, 21: 1.25 };
const pics = PLACES.map((p, i) => { const im = new Image(); im.alt = ''; im.decoding = 'async'; im.style.setProperty('--grown', GROWN[i] || 1); $('places').append(im); return im; });
/** The big picture where the screen can show it, the smaller one on a phone (or if the big one won't open). */
const show = (im, i, wide) => { const at = `/assets/games/space-voyage/r${String(i).padStart(2, '0')}`; im.onerror = () => { im.onerror = null; im.src = at + '.webp'; }; im.src = wide * (devicePixelRatio || 1) > 1250 ? at + '-big.avif' : at + '.webp'; };
const wideNow = () => narrow ? W * 1.16 : Math.min(H * .92, W * .74);
const fetchOne = k => { if (pics[k] && !pics[k].src) show(pics[k], k, wideNow() * (GROWN[k] || 1)); };
const fetchNear = i => { for (let k = i - 1; k <= i + 6; k++) fetchOne(k); };
fetchNear(0);
PLACES.forEach((p, i) => {
  const a = document.createElement('a'); a.href = '#voyage'; a.setAttribute('aria-label', p[0]);
  a.onclick = e => { e.preventDefault(); scrollTo({ top: placeTop(i), behavior: still ? 'auto' : 'smooth' }); };
  $('rail').append(a);
  const li = document.createElement('li'); li.textContent = `${p[0]}. ${p[1]} ${p[2]}`; $('reader').append(li);
});
const dots = [...$('rail').children];
let vTop = 0, vLen = 1, jTop = 0, headTop = 0;
const measure = () => {
  W = innerWidth; H = innerHeight; narrow = W <= 760; dpr = Math.min(2, devicePixelRatio || 1);
  vTop = voyage.offsetTop; vLen = voyage.offsetHeight - H; jTop = join.offsetTop; headTop = join.querySelector('h2').getBoundingClientRect().top + scrollY;
  for (const c of [stars, ship, flame, map, halo]) { const r = c.getBoundingClientRect(); c.width = Math.round((c === stars || c === ship ? W : r.width) * dpr); c.height = Math.round((c === stars || c === ship ? H : r.height) * dpr); }
  drawMap.w = 0;
};
const placeTop = i => vTop + vLen * (i + .5) / N;

/* The rockets, and each one's engines in its picture (900 by 1500): across, down, and half the flame's width where it leaves the nozzle.
   The pictures hold the hull alone. Every flame is drawn live. */
const ENGINES = { classic: [[433, 916, 92]], 's1-stellaris': [[449, 990, 30]], 's1-nova': [[464, 877, 36]], 's1-nova-v2': [[457, 893, 36]], 's1-titan': [[140, 990, 42], [313, 912, 26], [454, 997, 54], [600, 916, 26], [779, 1003, 42]], 's1-eclipse': [[493, 909, 28]], 's1-vanguard': [[447, 1003, 42]], 's1-avalanche': [[442, 909, 36]] };
const reach = half => 100 + half * 6.4;
const fleet = ROCKETS.map(r => { const im = new Image(); return { key: r[0], outer: r[1], core: r[2], im, engines: ENGINES[r[0]] }; });
const by = k => fleet.find(r => r.key === k);
/* You fly the Classic. The others are fetched when you get near their section. */
const lead = by('classic'), fetchRocket = r => { if (!r.im.src) r.im.src = `/assets/games/space-voyage/${r.key}.webp?v=7`; };
fetchRocket(lead);
const WINGS = [['s1-vanguard', -.17, .1, .6], ['s1-nova-v2', .17, .1, .6], ['s1-titan', -.3, .24, .48], ['s1-stellaris', .3, .24, .48], ['s1-eclipse', -.41, .4, .4], ['s1-avalanche', .41, .4, .4]];
/** The rest of the fleet, in a wedge either side of the Classic, for the last page. */
function wings(c, x, y, tall, lean, time, flat) {
  WINGS.forEach((w, i) => {
    if (narrow && i > 3) return; const out = narrow ? Math.sign(w[1]) * (i < 2 ? .27 : .4) : w[1], drop = (narrow ? [.3, .3, .02, .02][i] : w[2]) * flat; const r = by(w[0]);
    rocket(c, r, x + out * W + steer * (60 + i * 6), y + drop * tall + (still ? 0 : Math.sin(time * 1.1 + i * 1.9) * 7), tall * w[3] * (narrow ? .74 : 1), lean * .8, 1, time + i);
  });
}

const stars = $('stars'), ship = $('ship'), flame = $('flame'), map = $('map'), deck = $('deck'), halo = $('halo');
const field = Array.from({ length: 420 }, () => ({ x: Math.random(), y: Math.random(), z: .15 + Math.random() ** 2.2 * .85, t: Math.random() * 6 }));

/* Fire, worked out for every pixel by the graphics chip, then stamped behind each engine. One sheet holds them all: the Classic in flight
   on the left, one small flame per rocket on the right. Sizes across and along are in nozzle widths. */
const FLIGHT = { x: 0, y: 0, w: 512, h: 768, wide: 6, long: 10 }, PARKED = fleet.map((r, i) => ({ x: 512 + (i % 4) * 192, y: (i >> 2) * 384, w: 192, h: 384, wide: 3, long: 7 }));
const fire = (() => {
  const sheet = document.createElement('canvas'); sheet.width = 1280; sheet.height = 768; const gl = sheet.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!gl) return null;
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
  for (const [i, e] of r.engines.entries()) burn(c, e[0] * u, (e[1] - 8) * u, e[2] * u, reach(e[2]) * u * push, cell || PARKED[fleet.indexOf(r)], r, i % 2);
  c.drawImage(r.im, 0, 0, 900 * u, 1500 * u); c.restore();
}

let scroll = scrollY, speed = 0, last = performance.now(), shown = -1, at = { x: .5, y: 1.35, tall: .5 }, steer = 0, wish = 0, lean = 0, shift = 0;
addEventListener('pointermove', e => { wish = e.pointerType === 'mouse' ? clamp(e.clientX / W * 2 - 1, -1, 1) : wish; }, { passive: true });
addEventListener('touchmove', e => { wish = clamp(e.touches[0].clientX / W * 2 - 1, -1, 1); }, { passive: true });

/* The Classic's exhaust: gas leaves the engine the way it points, then falls behind. The flame is bent to follow it. */
let trail = [], flying = 0, thrust = 0, lastX = null;
/** How far sideways the gas lies a third, two thirds and all the way down the flame. */
function drag(x, y, nozzle, long, dt) {
  const out = H * (.62 + flying * .25 + Math.max(0, thrust) * .4), slow = Math.exp(-dt * 2.2);
  for (const q of trail) { q[0] += q[3] * dt; q[1] += q[4] * dt; q[3] *= slow; q[2] += dt; }
  trail.unshift([x, y, 0, -Math.sin(lean) * out, Math.cos(lean) * out]); while (trail.length > 2 && (trail[trail.length - 1][2] > 1.2 || trail.length > 150)) trail.pop();
  const side = [], cos = Math.cos(lean), sin = Math.sin(lean); let k = 0, was = [0, 0];
  for (const part of [1, 2, 3]) { const want = long * part / 3; for (; k < trail.length; k++) { const dx = trail[k][0] - x, dy = trail[k][1] - y, here = [dx * cos + dy * sin, -dx * sin + dy * cos]; if (here[1] >= want) { const u = (want - was[1]) / (here[1] - was[1] || 1); side.push(mix(was[0], here[0], u)); break; } was = here; } if (side.length < part) side.push(was[0]); }
  return side.map(v => clamp(v / nozzle, -4, 4));
}

function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; const time = now / 1000;
  const top = scrollY; speed = mix(speed, (top - scroll) / Math.max(dt, .008) / H, 1 - Math.exp(-dt * 9)); scroll = top;
  const rush = still ? 0 : clamp(speed, -5, 5);

  /* Each place waits a while, then gives way quickly to the next. */
  const raw = clamp((top - vTop) / vLen * N, 0, N - .001), step = Math.floor(raw), part = raw - step;
  const now0 = clamp(part < .3 ? step - 1 + ease((part + .3) / .6) : part > .7 ? step + ease((part - .7) / .6) : step, 0, N - 1);
  const place = Math.round(clamp(now0, 0, N - 1)), before = top < vTop - H * .15, after = clamp((top - vTop - vLen) / (H * .7), 0, 1);
  fetchNear(place);
  const home = clamp((top - jTop + H * .8) / (H * .6), 0, 1); if (home > 0) fetchOne(21);
  pics.forEach((im, i) => {
    if (home > 0 && i === 21) { im.style.opacity = (home * .75).toFixed(3); im.style.transform = `translate3d(${(narrow ? 0 : -.14 * W) + steer * -14}px,${-.2 * H}px,0) scale(1)`; return; }
    const d = i - now0;
    if (Math.abs(d) >= 1 || after >= 1 && i !== N - 1) { if (im.style.opacity !== '0') im.style.opacity = '0'; return; }
    let y = -d * H * 1.02, s = 1 - Math.abs(d) * .3, o = clamp(1.25 - Math.abs(d) * 1.35, 0, 1), x = steer * -14;
    if (i === 0) { const low = 1 - ease(clamp((top - vTop * .25) / (vTop * .95), 0, 1)); y += low * H * (narrow ? .5 : .62); s *= 1 + low * (narrow ? .75 : .95); x += low * (narrow ? 0 : -.14 * W); }
    y -= -after * H * .8; o *= 1 - after;
    im.style.opacity = o.toFixed(3); im.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(s / (GROWN[i] || 1)).toFixed(4)})`;
  });
  $('tint').style.background = `radial-gradient(circle at ${narrow ? 50 : 64}% 42%, ${TINTS[place]}, transparent 72%)`; $('tint').style.opacity = before ? .25 : .55 * (1 - after);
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
  const goal = inJoin ? narrow ? { x: .5, y: Math.min(.19, (headTop - top) / H - .145), tall: .19 } : { x: .5, y: .21, tall: .36 } : mid ? { x: narrow ? .5 : .64, y: -.6, tall: .34 } : before ? { x: .5, y: narrow ? .55 : .6, tall: narrow ? .36 : .5 } : { x: narrow ? .5 : .64, y: narrow ? .64 : .64, tall: narrow ? .32 : .4 };
  if (inJoin && at.y < -.4 && speed >= 0) { at.y = 1.3; at.x = .5; }
  /* Through the places it corkscrews: out to one side of each, across in front of the next gap, back behind the one after. It climbs when you hurry. */
  const inside = !before && !inJoin && !mid; flying = still ? 0 : mix(flying, inside ? 1 : 0, 1 - Math.exp(-dt * 3)); thrust = mix(thrust, rush, 1 - Math.exp(-dt * 4));
  if (inside && !still) {
    const turn = (raw - .5) * Math.PI, side = Math.cos(turn), near0 = Math.sin(turn), wide = ease(clamp(raw / 1.1, 0, 1)), reach = (side > 0 ? (narrow ? .19 : .155) : (narrow ? .19 : .095)) * (.8 + .2 * Math.sin(step * 2.3));
    goal.x += side * reach * wide; goal.y += (-.05 * near0 + .045 * Math.sin(raw * 1.7)) * wide; goal.tall *= (narrow ? .86 : .92) * (1 + .24 * near0 * wide);
  }
  const pull = still ? 1 : 1 - Math.exp(-dt * (mid ? 1.6 : inside ? 4.2 : 2.6)); for (const k of ['x', 'y', 'tall']) at[k] = mix(at[k], goal[k], pull);
  steer = still ? 0 : mix(steer, wish, 1 - Math.exp(-dt * 3.4));
  if (top > vTop + vLen) fleet.forEach(fetchRocket);
  const p = ship.getContext('2d'); p.setTransform(dpr, 0, 0, dpr, 0, 0); p.clearRect(0, 0, W, H);
  const roam = flying * (narrow ? .06 : .046);
  const px = (at.x + roam * (Math.sin(time * .83) + .4 * Math.sin(time * 1.9 + 1))) * W + steer * Math.min(W * .16, 190), py = (at.y + flying * (.022 * Math.sin(time * 1.21 + 2) - clamp(thrust * .035, -.07, .1))) * H + (still ? 0 : Math.sin(time * 1.3) * 5), tall = at.tall * H;
  const across = lastX === null || still ? 0 : (px - lastX) / Math.max(dt, .008) / W; lastX = px; lean = mix(lean, clamp(across * (inside ? 1.9 : 1), -.55, .55), 1 - Math.exp(-dt * 6));
  if (at.y > -.5) {
    if (inJoin && fire) fleet.forEach((r, i) => fire.paint(PARKED[i], r, still ? 1 : time % 600, i * 1.7, [0, 0, 0]));
    if (inJoin) wings(p, px, at.y * H, tall, lean, time, .5);
    const u = tall / 1500, engine = lead.engines[0], ex = (engine[0] - 450) * u, ey = (engine[1] - 508) * u, push = 1 + flying * .22 + clamp(Math.abs(rush) * .25, 0, .7);
    if (fire) fire.paint(FLIGHT, lead, still ? 1 : time % 600, 3, still ? [0, 0, 0] : drag(px + ex * Math.cos(lean) - ey * Math.sin(lean), py + ex * Math.sin(lean) + ey * Math.cos(lean), engine[2] * u, reach(engine[2]) * u * push, dt));
    rocket(p, lead, px, py, tall, lean, push, time, FLIGHT);
  }
  const cta = $('cta'), big = top < H * .7 || top > jTop - H * .4; cta.style.opacity = big ? 0 : 1; cta.style.visibility = big ? 'hidden' : 'visible';
  $('maker').style.opacity = clamp(1 - (top - H * .3) / (H * .3), 0, 1); $('maker').style.pointerEvents = top > H * .6 ? 'none' : '';

  if (near(flame)) {
    const f = flame.getContext('2d'), box = flame.getBoundingClientRect(); f.setTransform(dpr, 0, 0, dpr, 0, 0); f.clearRect(0, 0, box.width, box.height);
    if (fire) fleet.forEach((r, i) => fire.paint(PARKED[i], r, still ? 1 : time % 600, i * 1.7, [0, 0, 0]));
    parked.forEach(([im, r]) => { if (!im.naturalWidth) return; const b = im.getBoundingClientRect(), u = b.width / 900; r.engines.forEach((e, i) => burn(f, b.left - box.left + e[0] * u, b.top - box.top + (e[1] - 8) * u, e[2] * u * (r === lead ? .84 : 1), Math.min(reach(e[2]), 1270 - e[1]) * u, PARKED[fleet.indexOf(r)], r, i % 2)); });
  }
  if (near(deck)) deal(dt);
  if (!still && near($('play'))) land();
  if (near(orbit)) spin(time, dt);
  if (near(map)) drawMap(time, dt);
  requestAnimationFrame(frame);
}
const parked = [...document.querySelectorAll('#lineup img')].map(im => [im, by(im.dataset.key)]);
const near = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < H; };

/* The two phones swing in from either side as their section scrolls up, and drift apart a little as it leaves. */
const [far1, near1] = $('phones').children;
function land() {
  const b = $('phones').getBoundingClientRect(), e = 1 - (1 - clamp((H - b.top) / (H * .82), 0, 1)) ** 2.4, off = clamp(-b.top / H, 0, 1);
  far1.style.transform = `translate(${mix(-95, 9, e).toFixed(2)}%,${(mix(46, -5, e) - off * 12).toFixed(2)}%) rotateY(${mix(68, 11, e).toFixed(2)}deg) rotateZ(${mix(-20, 0, e).toFixed(2)}deg) scale(${mix(.7, .9, e).toFixed(3)})`;
  near1.style.transform = `translate(${mix(14, 0, e).toFixed(2)}%,${(mix(120, 3, e) + off * 10).toFixed(2)}%) rotateY(${mix(-62, -9, e).toFixed(2)}deg) rotateZ(${mix(-16, 0, e).toFixed(2)}deg)`;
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
const FACTS = [16, 2, 6, 4, 17, 10, 19, 8, 13, 7, 0, 22]; let told = 0;
const LEARN = { 13: 'One lap around the galaxy takes the Sun about 230 million years.' };
function tell() { const i = FACTS[told]; $('bigfact').textContent = LEARN[i] || PLACES[i][2]; show($('factpic'), i, Math.min(H * 1.04, W * (narrow ? 1.2 : .7))); }
$('another').onclick = () => { const s = $('learn'); s.classList.add('out'); setTimeout(() => { told = (told + 1) % FACTS.length; tell(); s.classList.remove('out'); }, still ? 0 : 320); };
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { tell(); o.disconnect(); } }, { rootMargin: '600px' }).observe($('learn')); $('bigfact').textContent = PLACES[16][2];

/* Films play only while they are on screen. */
const films = new IntersectionObserver(es => es.forEach(e => { if (still) return; e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }), { rootMargin: '150px' });
document.querySelectorAll('video').forEach(v => films.observe(v));
addEventListener('resize', measure); addEventListener('load', measure); measure(); at.y = still ? .6 : 1.35; requestAnimationFrame(frame);
})();
