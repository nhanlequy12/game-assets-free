"use strict";
const $ = id => document.getElementById(id);
const stage = $("stage"), main = stage.getContext("2d", { alpha: false });
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const M = 4;              // spare pixels round the world, so that a shake never shows an edge
const PARTICLES = 220, EFFECTS = 26;
const FLASH_GAP = .55;    // seconds between two flashes of the whole picture: always under 2 a second
const IDLE = 6;           // seconds without a tap before the show starts
const pickOne = list => list[Math.random() * list.length | 0];

const packs = DATA.packs;
const cast = packs.find(p => p.kind === "creatures");
const shows = packs.filter(p => p.kind === "effects");
const byId = new Map(shows.flatMap(p => p.items.map(e => [p.id + "/" + e.id, e])));
for (const p of packs) for (const e of p.items) {
  e.pack = p;
  if (p.kind !== "effects") continue;
  let end = 0;
  e.ends = Array.from({ length: e.frames }, (_, i) => end += e.ticks ? e.ticks[i] / 60 : 1 / e.fps);
  e.total = end;
  e.glows = e.blend !== "pixel";
  e.light = e.colors[3];
}

// ---------- pictures ----------
function load(pack) {
  return pack.ready ??= Promise.all(pack.items.map(e => new Promise(done => {
    const im = new Image();
    im.onload = () => { e.img = im; done(); };
    im.onerror = done; // a picture that fails leaves its slot empty, the rest still plays
    im.src = e.sheet;
  }))).then(() => { pack.done = true; if (pack === tab) paintSlots(); });
}

// ---------- sound: silent until the first tap ----------
let audio, master, rainLevel, muted = false;
const buffers = {}, lastPlayed = {};
function wakeSound() {
  if (audio) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  audio = new Audio();
  master = audio.createGain();
  master.connect(audio.destination);
  audio.resume();
  for (const [name, b64] of Object.entries(DATA.sounds)) {
    const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    audio.decodeAudioData(raw.buffer).then(b => { buffers[name] = b; if (name === "rain_loop") rain(b); }, () => {}); // an old browser without Ogg stays silent
  }
  showSound();
}
function rain(buffer) { // very quiet, under everything else
  const s = audio.createBufferSource(), v = rainLevel = audio.createGain();
  s.buffer = buffer; s.loop = true; v.gain.value = place.rain;
  s.connect(v).connect(master);
  s.start();
}
function play(name, level = 1, rate = 1) {
  if (!name || !audio || muted || !buffers[name] || audio.currentTime - (lastPlayed[name] ?? -1) < .07) return;
  lastPlayed[name] = audio.currentTime;
  const s = audio.createBufferSource(), v = audio.createGain();
  s.buffer = buffers[name];
  s.playbackRate.value = rate * (.95 + Math.random() * .1);
  v.gain.value = level * (show.on ? .5 : .9);
  s.connect(v).connect(master);
  s.start();
}
function showSound() {
  const on = !!audio && !muted;
  $("sound").textContent = on ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", on);
}

// ---------- size: whole screen pixels per world pixel ----------
let S = 3, W = 1, H = 1, bank = 1, metre = 36, scene, world, w2, mirror, mg, dpr = 1;
function resize() {
  dpr = window.devicePixelRatio || 1;
  const cw = Math.max(1, Math.round(innerWidth * dpr)), ch = Math.max(1, Math.round(innerHeight * dpr));
  S = Math.max(1, Math.floor(Math.min(ch / 236, cw / 176)));
  const oldW = W, oldBank = bank;
  W = Math.ceil(cw / S);
  H = Math.ceil(ch / S);
  const free = H - $("deck").offsetHeight * dpr / S;
  bank = Math.round(free - clamp(free * .16, 22, 52));
  metre = clamp(W * .14, 26, 36);
  const size = [cw, ch, bank].join();
  if (place.size !== size) { place.build(oldW, oldBank); place.size = size; }
  if (stage.width === cw && stage.height === ch && mirror) return;
  stage.width = cw; stage.height = ch;
  world = sheetOf(W + M * 2, H + M * 2);
  w2 = world.getContext("2d");
  mirror = sheetOf(W + M * 2, H);
  mg = mirror.getContext("2d");
}

// ---------- one stage per pack ----------
let place, veil = 0;
function setStage() {
  const next = STAGES[tab.id] ?? village;
  if (next === place) return;
  place = next;
  for (const list of [effects, sparks, glints, rings, words]) list.length = 0;
  Object.assign(combo, { n: 0, t: 0 });
  showCount(0, "", false);
  shake = flash = stop = 0;
  resize();
  place.enter();
  veil = 1;
  rainLevel?.gain.setTargetAtTime(place.rain, audio.currentTime, .3);
  stage.setAttribute("aria-label", place.about);
}

// ---------- light, shake, sparks ----------
const effects = [], sparks = [], glints = [], rings = [], words = [];
let shake = 0, stop = 0, lastStop = -9, flash = 0, flashColor = "#fff", lastFlash = -9, now = 0, real = 0, lean = false;

function addLight(x, y, r, color, life) {
  const near = glints.find(l => l.color === color && l.r === r && Math.abs(l.x - x) < 50);
  if (near) { near.life = near.max; return; } // fast tapping keeps one light burning instead of making it flicker
  if (glints.length < 24) glints.push({ x, y, r, color, life, max: life });
}
function addFlash(color, k) {
  if (calm.matches || real - lastFlash < FLASH_GAP) return;
  lastFlash = real; flash = k; flashColor = color;
}
function burst(x, y, colors, n, force, rise = 0) {
  if (lean) n = n >> 1;
  for (let i = 0; i < n && sparks.length < PARTICLES; i++) {
    const a = Math.random() * Math.PI * 2, v = force * (.3 + Math.random() * .7);
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - force * .5, g: rise ? -rise : 210, life: .35 + Math.random() * .5, c: colors[2 + (Math.random() * 4 | 0)], big: Math.random() < .35 });
  }
}
function say(x, y, text, color, size = 1) { if (words.length < 14) words.push({ x, y, text, color, size, t: 0 }); }

const combo = { n: 0, t: 0 };
function showCount(n, label, on) {
  const el = $("combo");
  el.firstElementChild.textContent = n;
  el.lastElementChild.textContent = label;
  el.classList.toggle("on", on);
}
function showCombo() {
  showCount(combo.n, "hit combo", combo.n > 1);
  if (!calm.matches) $("combo").firstElementChild.animate([{ transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 160, easing: "ease-out" });
}

// ---------- effects ----------
const scaleOf = e => e.ppm ? metre / e.ppm : Math.min(150, W * .66) / e.w;    // world pixels per sheet pixel, for the glowing packs
const reach = e => e.glows ? (e.ppm ? metre * 1.1 : 52) : 24;

function start(e, x, y, more) {
  if (effects.length >= EFFECTS) effects.shift();
  const f = { e, x, y, t: 0, hit: 0, ...more };
  effects.push(f);
  return f;
}
function fire(e, x, y) {
  if (!e.img || e.glows && e.kind !== "bolt" && real - e.last < .36) return; // big bright ones: under 3 a second, however fast the taps
  e.last = real;
  x = Math.round(x); y = Math.round(y);
  if (e.glows && !e.ppm) { const half = scaleOf(e) * e.w * .42; x = Math.round(clamp(x, half, W - half)); } // keeps the whole picture and its mark on screen
  const from = place.muzzle(x);
  if (e.kind === "bolt") {
    const sx = from ? from.x : 4, sy = from ? from.y : bank - 30;
    const d = Math.max(1, Math.hypot(x - sx, y - sy)), v = e.glows ? 400 : 330;
    start(e, sx, sy, { vx: (x - sx) / d * v, vy: (y - sy) / d * v, left: d / v, a: Math.atan2(y - sy, x - sx) });
    addLight(sx, sy, 34, e.light, .25);
    const [begin, end, rate, level] = e.sound;
    if (begin) play(begin, level); else play(end, level * .4, rate * 1.3);
  } else {
    start(e, x, y);
    if (e.kind === "area") play(e.sound[1], e.sound[3], e.sound[2]);
  }
}
const thenOf = e => e.then && byId.get(e.pack.id + "/" + e.then);

function land(e, x, y, soft) {
  const storm = /lightning|storm/.test(e.id), heavy = storm || e.glows;
  const struck = place.hit(x, y, reach(e), e, soft);
  if (struck && !place.quiet) showCombo();
  addLight(x, y - 6, soft ? 40 : heavy ? 96 : 70, e.light, soft ? .3 : .5);
  if (!place.quiet) burst(x, y - 3, e.colors, soft ? 3 : heavy ? 16 : 11, soft ? 50 : 105, /fire/.test(e.id) ? 30 : 0);
  if (y > bank && place === village) rings.push({ x, y, t: 0 });
  if (soft) return;
  play(e.sound[1], e.sound[3], e.sound[2]);
  if (place.quiet) return; // the ritual itself is the brightest thing there
  if (real - lastStop > .2) { lastStop = real; stop = struck ? (heavy ? .085 : .06) : .025; }
  if (!calm.matches) shake = Math.max(shake, heavy ? 3 : struck ? 2.2 : 1.2);
  if (heavy) addFlash(e.light, storm ? .2 : .12);
}
function moveEffect(f, dt) {
  const e = f.e;
  f.t += dt;
  if (e.kind === "bolt") {
    f.x += f.vx * dt; f.y += f.vy * dt; f.left -= dt;
    if (Math.random() < dt * 34 && sparks.length < PARTICLES) sparks.push({ x: f.x, y: f.y, vx: -f.vx * .12, vy: (Math.random() - .5) * 30, g: 30, life: .4, c: pickOne(e.colors.slice(2)), big: false });
    if (f.left > 0) return true;
    const next = thenOf(e);
    if (next) start(next, Math.round(f.x), Math.round(f.y + (next.ppm ? 0.25 * metre : 0)));
    else land(e, f.x, f.y);
    return false;
  }
  if (e.kind === "area") {
    if (f.t >= (f.hit + 1) * .45) { f.hit++; land(e, f.x, f.y - 10, true); }
    return f.t < Math.max(3, e.total);
  }
  const at = f.hit < e.hits.length ? e.ends[e.hits[f.hit]] - (e.ends[0]) : f.hit === 0 ? e.total * .62 : 1e9;
  if (f.t >= at) { f.hit++; land(e, f.x, f.y, f.hit > 1 && e.hits.length > 3 && f.hit % 2 === 0); }
  return f.t < e.total;
}
function frameOf(f) {
  const t = f.e.loop ? f.t % f.e.total : f.t, i = f.e.ends.findIndex(end => t < end);
  return i < 0 ? f.e.frames - 1 : i;
}

// ---------- the show ----------
const show = { on: false, wanted: !calm.matches, idle: 0, wait: 0, i: 0, turn: 0, back: null };
function startShow() {
  if (show.on) return;
  Object.assign(show, { on: true, wait: .6, i: 0, turn: packs.indexOf(tab), back: [tab, chosen] });
  hintNow();
}
function endShow() {
  show.idle = 0;
  if (!show.on) return;
  show.on = false;
  if (tab !== show.back[0]) openTab(...show.back);
  hintNow();
}
function runShow(dt) {
  if ((show.wait -= dt) > 0) return;
  const pack = packs[show.turn % packs.length], next = () => { show.i = 0; show.turn++; show.wait = 1.2; };
  if (!pack.done) { load(pack); show.wait = .3; return; }
  if (tab !== pack) { openTab(pack, 0); hintNow(); show.wait = 1.3; return; }
  if (pack.kind === "creatures") { const rest = place.show(show.i++); if (rest) show.wait = rest; else next(); return; }
  const plan = pack.items.flatMap((e, i) => e.kind === "bolt" ? [i, i] : [i]);
  if (place.quiet) plan.push(...plan); // time for a few more lanterns
  if (show.i >= plan.length) { next(); return; }
  const n = plan[show.i++], e = pack.items[n], again = plan[show.i] === n;
  choose(n);
  fireAt(e, show.i);
  show.wait = again ? .42 : e.kind === "area" ? 1.7 : place.quiet ? 3.2 : 1.05;
}
function fireAt(e, i) { // aims by itself: for the show and for the Space key
  const t = place.target(i);
  fire(e, t.x, /splash/.test(e.id) ? bank + 8 : /strike/.test(e.id) || e.ppm && e.kind !== "bolt" ? t.foot : t.y);
}

// ---------- drawing ----------
const flat = sheetOf(160, 110), fg = flat.getContext("2d");
function drawCreature(g, c) {
  const s = c.spec, a = s.anims[c.anim];
  if (!s.img) return;
  const f = a.loop ? Math.floor(c.t * a.fps) % a.frames : Math.min(a.frames - 1, Math.floor(c.t * a.fps));
  const x = Math.round(c.x), y = Math.round(c.y), sx = f * s.w, sy = a.row * s.h, left = c.dir < 0 ? x + s.px - s.w : x - s.px, top = y - s.py;
  g.globalAlpha = .4 * c.fade; g.fillStyle = "#050d12";
  const half = Math.round(s.w * .27);
  g.fillRect(x - half, y - 1, half * 2, 3); g.fillRect(x - half + 4, y - 2, half * 2 - 8, 5);
  g.globalAlpha = Math.max(0, Math.ceil(c.fade * 4) / 4);
  let from = s.img, fx = sx, fy = sy;
  if (c.hurt > .06) { // struck: the picture goes pale, the mark is put back on top below
    fg.globalCompositeOperation = "copy"; fg.drawImage(s.img, sx, sy, s.w, s.h, 0, 0, s.w, s.h);
    fg.globalCompositeOperation = "source-atop"; fg.fillStyle = "#fff3d680"; fg.fillRect(0, 0, s.w, s.h);
    from = flat; fx = fy = 0;
  }
  if (c.dir < 0) { g.save(); g.translate(left + s.w, top); g.scale(-1, 1); g.drawImage(from, fx, fy, s.w, s.h, 0, 0, s.w, s.h); g.restore(); }
  else g.drawImage(from, fx, fy, s.w, s.h, left, top, s.w, s.h);
  const [mx, my] = s.marks[c.anim][f];
  if (c.dir < 0 || from === flat) g.drawImage(s.img, sx + mx, sy + my, 25, 9, c.dir < 0 ? left + s.w - mx - 25 : left + mx, top + my, 25, 9);
  g.globalAlpha = 1;
  if (c.bar > 0 && c.hp > 0) {
    const w = 26, bx = x - 13, by = y - Math.round(s.h * .82);
    g.fillStyle = "#07131d"; g.fillRect(bx - 1, by - 1, w + 2, 5);
    g.fillStyle = "#5a2a1c"; g.fillRect(bx, by, w, 3);
    g.fillStyle = "#f2c76a"; g.fillRect(bx, by, Math.ceil(w * c.hp / s.health), 3);
  }
}
function drawPixel(g, f) {
  const e = f.e, i = frameOf(f);
  g.save();
  g.translate(Math.round(f.x), Math.round(f.y));
  if (f.a) g.rotate(Math.round(f.a / Math.PI * 16) * Math.PI / 16);
  g.drawImage(e.img, i % e.cols * e.w, Math.floor(i / e.cols) * e.h, e.w, e.h, -e.px, -e.py, e.w, e.h);
  g.restore();
}
function drawGlow(f, ox, oy, mirrored) {
  const e = f.e, i = frameOf(f), k = scaleOf(e) * S;
  main.save();
  if (mirrored) { main.translate((f.x + ox) * S, (2 * bank - f.y + oy) * S); main.scale(1, -1); main.globalAlpha = .3; }
  else main.translate((f.x + ox) * S, (f.y + oy) * S);
  if (f.a) main.rotate(f.a);
  main.globalCompositeOperation = e.blend;
  main.drawImage(e.img, i % e.cols * e.w, Math.floor(i / e.cols) * e.h, e.w, e.h, -e.px * k, -e.py * k, e.w * k, e.h * k);
  main.restore();
}
function glowAt(g, x, y, r, color, a) {
  g.globalAlpha = a;
  g.drawImage(lightOf(color), Math.round(x - r), Math.round(y - r), r * 2, r * 2);
}
const drops = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), v: .8 + Math.random() * .5 }));

function drawVillage(g, t) {
  const sc = scene;
  // the spare edge repeats the outer pixels closely enough to pass during a shake
  g.drawImage(sc.back, -M, -M, W + M * 2, H + M * 2);
  g.drawImage(sc.back, 0, 0);
  for (const s of sc.stars) {
    g.fillStyle = Math.sin(t * 1.6 + s.p) > .2 ? "#d9e6d2" : "#6f9aa0";
    g.fillRect(s.x, s.y, 1, 1);
    if (s.b && Math.sin(t * 1.6 + s.p) > .8) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
  }
  const drift = Math.floor(t * 3) % (W * 2);
  g.globalAlpha = .55;
  g.drawImage(sc.cloud, -drift, Math.round(sc.moon.y - 26)); g.drawImage(sc.cloud, W * 2 - drift, Math.round(sc.moon.y - 26));
  g.globalAlpha = 1;
  for (const s of sc.smoke) for (let i = 0; i < 7; i++) {
    const k = (t * .16 + i / 7) % 1;
    g.globalAlpha = .28 * (1 - k); g.fillStyle = "#8fb0ac";
    g.fillRect(Math.round(s.x + Math.sin(k * 7 + t * .4) * 3 + k * 10), Math.round(s.y - k * 34), 2 + (k * 4 | 0), 2 + (k * 3 | 0));
  }
  g.globalAlpha = 1;
  for (const l of sc.lamps) drawLamp(g, l, t);
  g.globalCompositeOperation = "lighter";
  for (const w of sc.windows) glowAt(g, w.x, w.y, w.r, "#ff9a3c", .5 + Math.sin(t * 2 + w.p) * .07);
  for (const l of sc.lamps) glowAt(g, l.x, l.y + 6, 24, SILK[l.c][0], .62 + Math.sin(t * 1.7 + l.p) * .1);
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
}

// The river: everything above the bank again, upside down, in rows that sway
function drawRiver(g, t) {
  const sc = scene, deep = H - bank;
  mg.globalCompositeOperation = "copy";
  mg.drawImage(world, 0, M + bank - Math.min(bank, deep * 2), world.width, Math.min(bank, deep * 2), 0, 0, world.width, Math.min(bank, deep * 2));
  const src = Math.min(bank, deep * 2);
  g.fillStyle = "#07202c"; g.fillRect(-M, bank, W + M * 2, deep + M);
  g.globalAlpha = .74;
  for (let y = 0; y < deep; y++) {
    const from = src - 1 - Math.round(y * 1.7);
    if (from < 0) break;
    g.drawImage(mirror, 0, from, mirror.width, 1, -M + Math.round(Math.sin(y * .62 + t * 1.9) * (.6 + y * .07) + Math.sin(y * .23 - t) * .8), bank + y, mirror.width, 1);
  }
  g.globalAlpha = 1;
  for (let y = 0; y < deep; y += 1) { g.globalAlpha = .1 + Math.min(.5, y / 60); g.fillStyle = "#082534"; g.fillRect(-M, bank + y, W + M * 2, 1); }
  g.fillStyle = "#8fd0cf";
  for (let i = 0; i < W / 7; i++) {
    const y = 2 + i * 13 % Math.max(4, deep - 3), x = (i * 53.7 + Math.sin(t * .5 + i) * 7) % W, k = Math.sin(t * 1.3 + i * 2.1);
    if (k > .1) { g.globalAlpha = k * .3; g.fillRect(Math.round(x), bank + y, 3 + (i % 4) * 2, 1); }
  }
  g.globalAlpha = .5; g.fillStyle = "#0a1a20"; g.fillRect(-M, bank, W + M * 2, 2);
  for (const r of rings) {
    g.globalAlpha = 1 - r.t; g.fillStyle = "#b0eef0";
    const w = Math.round(6 + r.t * 30);
    g.fillRect(r.x - w, r.y, 6, 1); g.fillRect(r.x + w - 6, r.y, 6, 1); g.fillRect(r.x - (w >> 1), r.y + 2 + (w >> 4), w, 1); g.fillRect(r.x - (w >> 1), r.y - 2 - (w >> 4), w, 1);
  }
  g.globalAlpha = 1;
  drawBoat(g, W * (W > 300 ? .34 : .56) + Math.sin(t * .2) * 6, bank + 13 + Math.sin(t * 1.1));
  for (const l of sc.lotus) drawLotus(g, l, t);
  g.globalCompositeOperation = "lighter";
  for (const l of sc.lotus) glowAt(g, l.x, l.y, 18, "#ff9a5c", .7);
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  for (const f of effects) if (!f.e.glows && f.y > bank - 12) drawPixel(g, f);
}
function drawRain(g) { // and the near plants
  if (!calm.matches) {
    g.fillStyle = "#a9d3d6"; g.globalAlpha = .22;
    for (const d of drops) g.fillRect(Math.round(d.x * (W + 40) - d.y * 22), Math.round(d.y * H), 1, 5);
    g.globalAlpha = 1;
  }
  g.drawImage(scene.front, 0, 0);
}
function draw() {
  const g = w2, t = now;
  g.setTransform(1, 0, 0, 1, M, M);
  g.imageSmoothingEnabled = false;
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  place.back(g, t);
  g.globalCompositeOperation = "lighter";
  for (const l of glints) glowAt(g, l.x, l.y, l.r, l.color, Math.min(1, l.life / l.max * 1.3));
  for (const f of effects) glowAt(g, f.x, f.y - (f.e.kind === "bolt" ? 0 : 8), f.e.kind === "bolt" ? 38 : 48, f.e.light, f.e.kind === "bolt" ? .75 : .5 * Math.max(0, 1 - f.t / f.e.total * (f.e.loop ? 0 : 1)));
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  place.things(g, t);
  for (const f of effects) if (!f.e.glows) drawPixel(g, f);
  drawSparks(g);
  place.over(g, t);

  // On screen: whole pixels first, then the glowing packs at full resolution
  const ox = shake > .3 ? Math.round((Math.random() * 2 - 1) * Math.min(M, shake)) : 0, oy = shake > .3 ? Math.round((Math.random() * 2 - 1) * Math.min(M, shake)) : 0;
  main.setTransform(1, 0, 0, 1, 0, 0);
  main.globalAlpha = 1; main.globalCompositeOperation = "source-over"; main.imageSmoothingEnabled = false;
  main.drawImage(world, (ox - M) * S, (oy - M) * S, world.width * S, world.height * S);
  main.imageSmoothingEnabled = true;
  const bright = effects.filter(f => f.e.glows);
  if (bright.length && !lean && place === village) {
    main.save(); main.beginPath(); main.rect(0, bank * S, W * S, (H - bank) * S); main.clip();
    for (const f of bright) drawGlow(f, ox, oy, true);
    main.restore();
  }
  for (const f of bright) drawGlow(f, ox, oy, false);
  if (flash > .01) { main.globalAlpha = flash; main.fillStyle = flashColor; main.fillRect(0, 0, stage.width, stage.height); main.globalAlpha = 1; }
  if (veil > .01) { main.globalAlpha = Math.min(1, veil * 1.4); main.fillStyle = "#07131d"; main.fillRect(0, 0, stage.width, stage.height); main.globalAlpha = 1; }
  main.textAlign = "center"; main.textBaseline = "alphabetic";
  for (const w of words) {
    const size = 8 * S * w.size, x = Math.round(clamp(w.x, 20, W - 20)) * S, y = Math.round(w.y - 16 * (1 - (1 - Math.min(1, w.t * 2)) ** 3)) * S;
    main.globalAlpha = clamp((.95 - w.t) * 5, 0, 1);
    main.font = `${size}px "Village Pixel"`;
    main.fillStyle = "#07131d";
    for (const [dx, dy] of [[-S, 0], [S, 0], [0, -S], [0, S], [S, S]]) main.fillText(w.text, x + dx * w.size, y + dy * w.size);
    main.fillStyle = w.color; main.fillText(w.text, x, y);
  }
  main.globalAlpha = 1;
  if (aim.shown && !show.on) {
    const x = Math.round(aim.x) * S, y = Math.round(aim.y) * S, r = (5 + Math.round(aim.kick * 4)) * S;
    main.fillStyle = tab.kind === "effects" ? tab.items[chosen].colors[4] : "#fbeed0";
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) main.fillRect(x + a * r - (a ? S : 0), y + b * r - (b ? S : 0), a ? S * 3 : S, b ? S * 3 : S);
    main.fillRect(x, y, S, S);
  }
}
function drawSparks(g) {
  for (const p of sparks) { g.fillStyle = p.c; const s = p.big && p.life > .15 ? 2 : 1; g.fillRect(Math.round(p.x), Math.round(p.y), s, s); }
}

// ---------- time ----------
const keep = (list, test) => { let n = 0; for (const v of list) if (test(v)) list[n++] = v; list.length = n; };
let last = 0, loopId = 0, slow = 0;
const stats = { frames: 0, time: 0, fps: 0 };
function stepWater(d) {
  for (const l of scene.lotus) { l.x += l.v * d; if (l.x > W + 10) l.x = -10; }
  for (const r of drops) { r.y += r.v * d; if (r.y > 1) { r.y = 0; r.x = Math.random(); if (rings.length < 10 && Math.random() < .25) rings.push({ x: Math.random() * W | 0, y: bank + 4 + Math.random() * (H - bank) * .5 | 0, t: .55 }); } }
}
function step(dt) {
  real += dt;
  const still = stop > 0, d = still ? 0 : dt;
  stop -= dt;
  now += d;
  veil = Math.max(0, veil - dt * 2.4);
  shake *= Math.max(0, 1 - 9 * dt); flash *= Math.max(0, 1 - 11 * dt); aim.kick *= Math.max(0, 1 - 12 * dt);
  keep(glints, l => (l.life -= dt) > 0);
  keep(words, w => (w.t += dt) < .95);
  keep(rings, r => (r.t += dt * 1.6) < 1);
  if (still) return;
  keep(sparks, p => { p.vy += p.g * d; p.vx *= 1 - 1.6 * d; p.x += p.vx * d; p.y += p.vy * d; return (p.life -= d) > 0; });
  place.step(d);
  const old = effects.splice(0);
  for (const f of old) if (moveEffect(f, d)) effects.push(f);
  if (combo.n && (combo.t -= d) < 0) { combo.n = 0; $("combo").classList.remove("on"); }
  if (show.on) runShow(d); else if (show.wanted && (show.idle += d) > IDLE) startShow();
}
function tick(at) {
  loopId = requestAnimationFrame(tick);
  const dt = Math.min(.05, (at - last) / 1000 || 0);
  stats.frames++; stats.time += (at - last) / 1000 || 0;
  if (stats.time > 1) { stats.fps = stats.frames / stats.time; slow = stats.fps < 45 ? slow + 1 : 0; if (slow > 3) lean = true; stats.frames = stats.time = 0; }
  last = at;
  step(dt);
  draw();
  paintChosen();
}
function run() { cancelAnimationFrame(loopId); last = performance.now(); loopId = requestAnimationFrame(tick); audio?.resume(); }
document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(loopId); audio?.suspend(); } else run(); });

// ---------- controls ----------
let tab = packs[0], chosen = 0, slots = [];
const KIND = { bolt: "Flies to your tap and bursts.", hit: "Lands where you tap.", area: "Stays for a few seconds." };
function openTab(pack, i = 0) {
  tab = pack;
  load(pack);
  for (const b of $("tabs").children) b.setAttribute("aria-selected", b.pack === pack);
  $("pitch").textContent = (pack.url ? "" : "Full pack: ") + pack.pitch;
  $("store").hidden = !pack.url;
  if (pack.url) $("store").href = pack.url;
  slots = pack.items.map((e, n) => {
    const b = document.createElement("button"), c = sheetOf(pack.kind === "creatures" ? e.w : e.glows ? 160 : 64, pack.kind === "creatures" ? e.h : 64);
    b.type = "button";
    b.innerHTML = `<i>${n + 1}</i><span></span>`;
    b.lastChild.textContent = e.name;
    b.setAttribute("aria-label", e.name);
    c.className = e.glows ? "glow" : "";
    b.append(c);
    b.onclick = () => { wakeSound(); endShow(); choose(n); place.pick?.(tab.items[n]); play("ui_click", .6); };
    b.canvas = c;
    return b;
  });
  $("bar").replaceChildren(...slots);
  $("deck").classList.toggle("few", slots.length < 6);
  $("deck").style.setProperty("--slots", slots.length);
  [...$("tabs").children].find(b => b.pack === pack)?.scrollIntoView({ block: "nearest", inline: "center" });
  paintSlots();
  choose(Math.min(i, slots.length - 1));
  setStage();
}
function choose(i) {
  if (slots[chosen]) paintSlot(chosen);
  chosen = i;
  slots.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
  const e = tab.items[i], b = document.createElement("b");
  b.textContent = e.name;
  $("what").replaceChildren(b, tab.kind === "effects" ? KIND[e.kind] : e.health ? "Pick it again for its next move." : "Pick it to place one more.");
}
function paintSlot(n, frame) {
  const e = tab.items[n], c = slots[n]?.canvas;
  if (!e.img || !c) return;
  const g = c.getContext("2d");
  g.clearRect(0, 0, c.width, c.height);
  if (tab.kind === "creatures") {
    const a = e.anims[e.anims.walk ? "walk" : "idle"], f = (frame ?? 0) % a.frames;
    g.drawImage(e.img, f * e.w, a.row * e.h, e.w, e.h, 0, 0, e.w, e.h);
    return;
  }
  const f = (frame ?? (e.glows ? e.icon[0] : Math.max(0, e.hits[0] ?? 0))) % e.frames, [, x, y, bw, bh] = e.icon ?? [0, 0, 0, e.w, e.h];
  const k = e.glows ? Math.min(c.width / bw, c.height / bh) : 1, w = bw * k, h = bh * k;
  g.imageSmoothingEnabled = e.glows;
  g.imageSmoothingQuality = "high";
  g.drawImage(e.img, f % e.cols * e.w + x, Math.floor(f / e.cols) * e.h + y, bw, bh, (c.width - w) / 2, (c.height - h) / 2, w, h);
}
const paintSlots = () => slots.forEach((_, n) => paintSlot(n));
let painted = -1;
function paintChosen() { // the chosen slot plays its own animation
  const e = tab.items[chosen], fps = e.fps ?? 14, f = Math.floor(real * fps) % (e.glows && !e.loop ? Math.min(e.frames, e.icon[0] + 9) : 1e9); // skips the dark end of a one-shot
  if (f === painted) return;
  painted = f;
  paintSlot(chosen, f);
}
function hintNow() {
  $("hint").textContent = show.on ? "Auto show. Tap anywhere to take over." : place.hint;
  $("auto").setAttribute("aria-pressed", show.on);
}

let spaces = 0;
const aim = { x: 0, y: 0, shown: false, kick: 0 };
function toWorld(ev) { return [ev.clientX * dpr / S, ev.clientY * dpr / S]; }
function act(x, y) {
  wakeSound();
  endShow();
  aim.kick = 1;
  if (place.tap) place.tap(x, y); else if (x === undefined) fireAt(tab.items[chosen], 0); else fire(tab.items[chosen], x, y);
}
stage.addEventListener("pointerdown", ev => {
  if (ev.button) return;
  [aim.x, aim.y] = toWorld(ev);
  aim.shown = ev.pointerType === "mouse";
  stage.classList.add("tapped"); // the focus ring is for the keyboard
  act(aim.x, aim.y);
});
stage.addEventListener("pointermove", ev => { [aim.x, aim.y] = toWorld(ev); aim.shown = ev.pointerType === "mouse"; if (!show.on) show.idle = 0; });
stage.addEventListener("blur", () => stage.classList.remove("tapped"));
stage.addEventListener("pointerleave", () => aim.shown = false);
stage.addEventListener("contextmenu", ev => ev.preventDefault());
addEventListener("keydown", ev => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const n = ev.key >= "1" && ev.key <= "9" ? +ev.key - 1 : -1;
  if (n >= 0) { wakeSound(); endShow(); if (n < slots.length) { choose(n); place.pick?.(tab.items[n]); play("ui_click", .6); } }
  else if (ev.key === " " && (document.activeElement === stage || document.activeElement === document.body)) {
    ev.preventDefault();
    if (ev.repeat) return;
    if (place.tap) { const t = place.target(spaces++); act(t.x, t.y); } else act();
  } else show.idle = 0;
});
$("sound").onclick = () => { if (!audio) wakeSound(); else { muted = !muted; master.gain.value = muted ? 0 : 1; } showSound(); };
$("auto").onclick = () => { wakeSound(); if (show.on) { show.wanted = false; endShow(); } else { show.wanted = true; startShow(); } };

$("tabs").append(...packs.map(p => {
  const b = document.createElement("button");
  b.type = "button"; b.setAttribute("role", "tab"); b.pack = p; b.textContent = p.name;
  b.onclick = () => { wakeSound(); endShow(); openTab(p); hintNow(); play("ui_click", .6); };
  return b;
}));
$("sfx").textContent = `${DATA.soundPack.name}, ${DATA.soundPack.pitch}`;
if (DATA.soundPack.url) $("sfx").href = DATA.soundPack.url;
openTab(tab);
const moreTabs = () => $("tabs").classList.toggle("more", $("tabs").scrollWidth - $("tabs").clientWidth - $("tabs").scrollLeft > 4);
$("tabs").addEventListener("scroll", moreTabs);
new ResizeObserver(() => { resize(); moreTabs(); }).observe($("deck"));
addEventListener("resize", resize);
hintNow();
load(tab).then(() => packs.forEach(load)); // what is on screen first
document.fonts.load('8px "Village Pixel"');
run();
