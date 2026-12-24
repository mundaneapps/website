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
let vTop = 0, vLen = 1, jTop = 0;
const measure = () => {
  W = innerWidth; H = innerHeight; narrow = W <= 760; dpr = Math.min(2, devicePixelRatio || 1);
  vTop = voyage.offsetTop; vLen = voyage.offsetHeight - H; jTop = join.offsetTop;
  for (const c of [stars, ship, flame, map]) { const r = c.getBoundingClientRect(); c.width = Math.round((c === stars || c === ship ? W : r.width) * dpr); c.height = Math.round((c === stars || c === ship ? H : r.height) * dpr); }
  drawMap.w = 0;
};
const placeTop = i => vTop + vLen * (i + .5) / N;

/* The rockets, and where each one's engines are in its picture (900 by 1500, hull top to flame). */
const ENGINES = { classic: [[430, 922]], 's1-stellaris': [[446, 975]], 's1-nova': [[464, 868]], 's1-nova-v2': [[464, 885]], 's1-titan': [[137, 1003], [312, 906], [448, 992], [593, 902], [780, 994]], 's1-eclipse': [[487, 901]], 's1-vanguard': [[446, 989]], 's1-avalanche': [[434, 900]] };
const fleet = ROCKETS.map(r => { const im = new Image(); im.src = `/assets/games/space-voyage/${r[0]}.webp`; return { key: r[0], outer: r[1], core: r[2], im, engines: ENGINES[r[0]] }; });
const by = k => fleet.find(r => r.key === k);
let lead = by('classic'), swap = 0;
/* You leave Earth in the Classic and move up a tier as you climb: the first place each one takes over at. */
const LEADS = [[0, 'classic', 'Classic'], [6, 's1-eclipse', 'Premium'], [12, 's1-titan', 'Epic'], [18, 's1-stellaris', 'Legendary']];
const leadAt = place => LEADS.filter(l => place >= l[0]).pop();
const WINGS = [['s1-vanguard', -.17, .1, .6], ['s1-nova-v2', .17, .1, .6], ['s1-titan', -.3, .24, .48], ['s1-stellaris', .3, .24, .48], ['s1-eclipse', -.41, .4, .4], ['s1-avalanche', .41, .4, .4]];
/** The rest of the fleet, in a wedge either side of the leader. gone: 0 with you, 1 flown off the top. */
function wings(c, x, y, tall, gone, lean, time, flat = 1) {
  WINGS.forEach((w, i) => {
    if (narrow && i > 3) return; const out = narrow ? Math.sign(w[1]) * (i < 2 ? .27 : .4) : w[1], drop = (narrow ? [.3, .3, .02, .02][i] : w[2]) * flat; const r = by(w[0]);
    const g = clamp(gone * 1.5 - (i >> 1) * .16, 0, 1.4), up = g * g * H * 1.5; if (y + drop * tall - up < -tall) return;
    rocket(c, r, x + out * W + steer * (60 + i * 6), y + drop * tall - up + (still ? 0 : Math.sin(time * 1.1 + i * 1.9) * 7), tall * w[3] * (narrow ? .74 : 1), lean * .8, 1 + g * 1.6, time + i);
  });
}

const stars = $('stars'), ship = $('ship'), flame = $('flame'), map = $('map'), deck = $('deck');
const field = Array.from({ length: 420 }, () => ({ x: Math.random(), y: Math.random(), z: .15 + Math.random() ** 2.2 * .85, t: Math.random() * 6 }));

/** A jet: soft layers that lengthen and shiver, drawn as light. */
function jet(c, x, y, wide, long, r, time, seed) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 5; k++) {
    const q = k / 4, sway = Math.sin(time * 17 + seed + k * 2.1) * wide * .11, len = long * mix(1, .42, q) * (1 + .13 * Math.sin(time * 31 + seed * 3 + k * 1.7)), w = wide * mix(1, .4, q);
    const g = c.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, (q > .5 ? r.core : r.outer) + 'c0'); g.addColorStop(.35, r.outer + '66'); g.addColorStop(1, r.outer + '00');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w * .42, y);
    c.bezierCurveTo(x - w, y + len * .22, x - w * .3 + sway, y + len * .6, x + sway * 1.8, y + len);
    c.bezierCurveTo(x + w * .3 + sway, y + len * .6, x + w, y + len * .22, x + w * .42, y); c.fill();
  }
  const s = wide * 5, g = c.createRadialGradient(x, y + wide * .5, 0, x, y + wide * .5, s); g.addColorStop(0, r.outer + '55'); g.addColorStop(1, r.outer + '00'); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2.4);
  c.restore();
}
/** A rocket with its middle at x, y; tall is the hull with its flame. */
function rocket(c, r, x, y, tall, lean, push, time) {
  if (!r.im.complete || !r.im.naturalWidth) return;
  const u = tall / 1500; c.save(); c.imageSmoothingQuality = 'high'; c.translate(x, y); c.rotate(lean); c.translate(-450 * u, -500 * u);
  const one = r.engines.length === 1;
  for (const [i, e] of r.engines.entries()) jet(c, e[0] * u, (e[1] - 12) * u, (one ? 58 : 38) * u, (one ? 560 : 400) * u * push, r, still ? 0 : time, i * 1.9);
  c.drawImage(r.im, 0, 0, 900 * u, 1500 * u); c.restore();
}

let scroll = scrollY, speed = 0, last = performance.now(), shown = -1, at = { x: .5, y: 1.35, tall: .5 }, steer = 0, wish = 0, lean = 0, shift = 0;
addEventListener('pointermove', e => { wish = e.pointerType === 'mouse' ? clamp(e.clientX / W * 2 - 1, -1, 1) : wish; }, { passive: true });
addEventListener('touchmove', e => { wish = clamp(e.touches[0].clientX / W * 2 - 1, -1, 1); }, { passive: true });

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
    s.y += ((still ? 0 : .018) + rush * .16) * s.z * dt * (1 + s.z); s.y -= Math.floor(s.y);
    const x = s.x * W - shift * s.z, y = s.y * H, l = Math.abs(rush) * s.z * 26;
    c.globalAlpha = clamp(s.z * (.65 + .35 * Math.sin(time * 1.4 + s.t)), .1, 1); c.strokeStyle = '#dff1ff'; c.lineWidth = .5 + s.z * 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - Math.sign(rush || 1) * l - .01); c.stroke();
  }

  /* The rocket: over Earth, up through the places, away; and back for the last page. */
  const inJoin = top > jTop - H * .55, mid = after > .02 && !inJoin;
  const goal = inJoin ? { x: .5, y: narrow ? .19 : .21, tall: narrow ? .25 : .36 } : mid ? { x: narrow ? .5 : .64, y: -.6, tall: .34 } : before ? { x: .5, y: narrow ? .55 : .6, tall: narrow ? .36 : .5 } : { x: narrow ? .5 : .64, y: narrow ? .66 : .7, tall: narrow ? .32 : .4 };
  if (inJoin && at.y < -.4 && speed >= 0) { at.y = 1.3; at.x = .5; }
  const pull = still ? 1 : 1 - Math.exp(-dt * (mid ? 1.6 : 2.6)); for (const k of ['x', 'y', 'tall']) at[k] = mix(at[k], goal[k], pull);
  const was = steer; steer = still ? 0 : mix(steer, wish, 1 - Math.exp(-dt * 3.4)); lean = mix(lean, clamp((steer - was) / Math.max(dt, .008) * .2, -.42, .42), 1 - Math.exp(-dt * 8));
  const tier = inJoin || before ? LEADS[0] : leadAt(place), want = by(tier[1]);
  if (want !== lead) { lead = want; swap = 1; } swap = Math.max(0, swap - dt * 1.5);
  const p = ship.getContext('2d'); p.setTransform(dpr, 0, 0, dpr, 0, 0); p.clearRect(0, 0, W, H);
  const px = at.x * W + steer * Math.min(W * .16, 190), py = at.y * H + (still ? 0 : Math.sin(time * 1.3) * 5), tall = at.tall * H;
  if (at.y > -.5) {
    if (before || top < H * 1.2) wings(p, px, at.y * H, tall, clamp((top - H * .06) / (H * .8), 0, 1), lean, time);
    if (inJoin) wings(p, px, at.y * H, tall, 0, lean, time, .5);
    const flash = still ? 0 : swap; rocket(p, lead, px, py, tall * (1 + .22 * flash * flash), lean, 1 + clamp(Math.abs(rush) * .35, 0, .9) + flash, time);
    if (flash > 0) { const R = tall * (.75 - flash * .25), g = p.createRadialGradient(px, py - tall * .05, 0, px, py - tall * .05, R); g.addColorStop(0, '#ffffff'); g.addColorStop(.25, lead.outer + 'aa'); g.addColorStop(1, lead.outer + '00'); p.globalCompositeOperation = 'lighter'; p.globalAlpha = flash ** 1.6; p.fillStyle = g; p.fillRect(px - R, py - tall * .05 - R, R * 2, R * 2); p.globalAlpha = 1; p.globalCompositeOperation = 'source-over'; }
  }
  const tag = $('tag'), tagged = !before && !inJoin && after < .1; tag.style.opacity = tagged ? 1 : 0; if (tagged) { tag.style.transform = `translate(${(px + tall * .32).toFixed(1)}px,${(py + tall * .16).toFixed(1)}px)`; if (tag.textContent !== tier[2]) tag.textContent = tier[2]; }
  const cta = $('cta'), big = top < H * .7 || top > jTop - H * .4; cta.style.opacity = big ? 0 : 1; cta.style.visibility = big ? 'hidden' : 'visible';
  $('maker').style.opacity = clamp(1 - (top - H * .3) / (H * .3), 0, 1); $('maker').style.pointerEvents = top > H * .6 ? 'none' : '';

  if (near(flame)) { const f = flame.getContext('2d'), w = flame.width / dpr, h = flame.height / dpr, e = ENGINES.classic[0], u = w / 900; f.setTransform(dpr, 0, 0, dpr, 0, 0); f.clearRect(0, 0, w, h); jet(f, e[0] * u, (e[1] - 12) * u, 58 * u, 330 * u, by('classic'), still ? 0 : time, 0); }
  if (near(deck)) deal(dt);
  if (near(map)) drawMap(time, dt);
  requestAnimationFrame(frame);
}
const near = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < H; };

/* The game's screens, dealt out like cards around the one you're looking at. */
const cards = [...deck.children], K = cards.length; let front = 0, pos = 0, grip = null, taken = false, dealt = 0;
deck.classList.add('dealt');
const labels = cards.map((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = f.dataset.name; b.onclick = () => { taken = true; turn(i); }; $('names').append(b); return b; });
const around = d => { d = ((d % K) + K) % K; return d > K / 2 ? d - K : d; };
function turn(i) {
  front = ((i % K) + K) % K; dealt = 0; $('said').textContent = cards[front].querySelector('figcaption').textContent;
  labels.forEach((b, k) => b.setAttribute('aria-pressed', k === front));
  const row = $('names'), b = labels[front]; if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
}
function deal(dt) {
  if (!grip) { pos += around(front - pos) * (still ? 1 : 1 - Math.exp(-dt * 6)); if (!taken && !still && !$('screens').matches(':hover,:focus-within') && (dealt += dt) > 4) turn(front + 1); }
  const wide = cards[0].offsetWidth, first = narrow ? .8 : .96, rest = narrow ? .5 : .66;
  cards.forEach((f, i) => {
    const d = around(i - pos), far = Math.abs(d), x = Math.sign(d) * wide * (Math.min(far, 1) * first + Math.max(0, far - 1) * rest), s = 1 - Math.min(far, 3) * .13;
    f.style.transform = `translate3d(${x.toFixed(1)}px,0,0) rotateY(${(-clamp(d, -1, 1) * 22).toFixed(2)}deg) scale(${s.toFixed(3)})`;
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

/* The sky: every constellation where it is, lit one star at a time. */
const lit = SKY.map(() => 0); let chosen = 0, until = 0, hand = null, drift = 5.0;
$('night').addEventListener('pointermove', e => { const r = map.getBoundingClientRect(); hand = [e.clientX - r.left, e.clientY - r.top, performance.now()]; });
function drawMap(time, dt) {
  const c = map.getContext('2d'), w = map.width / dpr, h = map.height / dpr, tall = h * .92, round = tall * 2.05;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); if (!still) drift += dt * .035;
  const X = ra => { let x = (drift - ra) / 24 * round; return ((x % round) + round) % round; }, Y = dec => h * .5 - dec / 180 * tall * 1.12;
  const middle = [narrow ? w * .5 : w * .66, h * .4]; const aim = hand && performance.now() - hand[2] < 4000 ? hand : middle; let best = 1e9, pickd = chosen;
  c.textAlign = 'center';
  SKY.forEach((k, i) => {
    const x0 = X(k[2][0][0]), pts = k[2].map(s => { let d = -(s[0] - k[2][0][0]); d = ((d + 36) % 24) - 12; return [x0 + d / 24 * round, Y(s[1]), s[2]]; });
    for (const off of [-round, 0, round]) {
      const q = pts.map(p => [p[0] + off, p[1], p[2]]); let cx = 0, cy = 0; for (const p of q) { cx += p[0] / q.length; cy += p[1] / q.length; }
      if (cx < -260 || cx > w + 260) continue;
      const far = Math.hypot(cx - aim[0], cy - aim[1]); if (far < best && k[2].length > 3) { best = far; pickd = i; }
      const g = lit[i], n = g * (q.length + 1);
      c.lineWidth = 1; c.strokeStyle = '#7fa3b8'; c.globalAlpha = .42; c.beginPath(); for (const [a, b] of k[3]) { c.moveTo(q[a][0], q[a][1]); c.lineTo(q[b][0], q[b][1]); } c.stroke();
      if (g > .01) { c.strokeStyle = '#ffd65c'; c.lineWidth = 1.6; for (const [a, b] of k[3]) { c.globalAlpha = clamp(n - Math.max(a, b), 0, 1) * .75; c.beginPath(); c.moveTo(q[a][0], q[a][1]); c.lineTo(q[b][0], q[b][1]); c.stroke(); } }
      q.forEach((p, s) => {
        const on = clamp(n - s, 0, 1), r = clamp(2.7 - p[2] * .38, .8, 3);
        c.globalAlpha = mix(.55, 1, on); c.fillStyle = on > .5 ? '#fff3c4' : '#b9cedb'; c.beginPath(); c.arc(p[0], p[1], r * (1 + on * .5), 0, 7); c.fill();
        if (on > .02) { const R = r * (9 + 2.5 * Math.sin(time * 3 + s * 1.7)), gl = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], R); gl.addColorStop(0, '#ffcf4acc'); gl.addColorStop(.3, '#ffb82e40'); gl.addColorStop(1, '#ffb82e00'); c.globalAlpha = on; c.fillStyle = gl; c.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R); }
      });
    }
    lit[i] = still ? +(i === chosen) : clamp(lit[i] + dt * (i === chosen ? .85 : -.5), 0, 1);
  });
  c.globalAlpha = 1;
  if (pickd !== chosen && time > until) { chosen = pickd; until = time + (aim === middle ? 3.2 : .45); }
  if (drawMap.said !== chosen) { drawMap.said = chosen; $('found').innerHTML = ''; const b = document.createElement('b'); b.textContent = SKY[chosen][0]; const f = document.createElement('p'); f.textContent = SKY[chosen][4]; $('found').append(b, SKY[chosen][1], f); }
}

/* The power-ups, in two rings around the one you picked. */
let held = 0, touched = 0;
function hold(i) {
  held = i; const p = POWERS[i]; $('powers').style.setProperty('--c', p[3]); $('pimg').src = `/assets/games/space-voyage/p${i}.webp`; $('pname').textContent = p[0]; $('pline').textContent = p[2]; $('pfrom').textContent = 'From ' + ({ 'Moon': 'the Moon', 'Asteroid Belt': 'the Asteroid Belt', 'Kuiper Belt': 'the Kuiper Belt', 'Heliopause': 'the Heliopause', 'Oort Cloud': 'the Oort Cloud', 'Orion Spur': 'the Orion Spur', 'Orion Nebula': 'the Orion Nebula', 'Pulsar Corridor': 'the Pulsar Corridor', 'Neutron Star': 'a neutron star', 'Supernova Remnant': 'a supernova', 'Perseus Arm': 'the Perseus Arm', 'Stellar Black Hole': 'a black hole', 'Galactic Halo': 'the Galactic Halo', 'Intergalactic Void': 'the Intergalactic Void' }[p[1]] || p[1]);
  balls.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
const balls = POWERS.map((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', p[0]); b.style.setProperty('--k', p[3]); const a = i / 23 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 36.5 : 43.5; b.style.setProperty('--x', (Math.cos(a) * r).toFixed(2)); b.style.setProperty('--y', (Math.sin(a) * r).toFixed(2)); b.innerHTML = `<img src="/assets/games/space-voyage/p${i}.webp" alt="" loading="lazy">`; b.onclick = () => { touched = performance.now(); hold(i); }; b.onpointerenter = e => { if (e.pointerType === 'mouse') b.onclick(); }; $('orbit').append(b); return b; });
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
