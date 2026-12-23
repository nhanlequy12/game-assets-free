"use strict";
// One small stage per pack. Each has: build (after a resize), enter, step, back, things, over, hit, target, muzzle.
// Everything in this file is drawn by code for this page and is not part of any pack.
// Idea for a pack of elements, not built: a potter's kiln yard. Fire hardens rows of clay pots, storm and ice shatter them,
// wind scatters the pieces, and the shelves fill up again.

const INK = "#191428";
const pick1 = list => list[Math.random() * list.length | 0];
const between = (a, b) => a + Math.random() * (b - a);

// A sprite painted pixel by pixel, with a dark outline and a pale copy for the moment of a hit.
function spriteOf(w, h, paint, outline = INK) {
  const cells = new Map(), put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x > 0 && y > 0 && x < w - 1 && y < h - 1) cells.set(y * w + x, c); };
  paint(put);
  const img = sheetOf(w, h), pale = sheetOf(w, h), g = img.getContext("2d"), p = pale.getContext("2d");
  const dot = (k, c, c2) => { g.fillStyle = c; g.fillRect(k % w, k / w | 0, 1, 1); p.fillStyle = c2; p.fillRect(k % w, k / w | 0, 1, 1); };
  if (outline) for (const k of cells.keys()) for (const n of [k - 1, k + 1, k - w, k + w]) if (!cells.has(n)) dot(n, outline, "#c9a878");
  for (const [k, c] of cells) dot(k, c, "#fff3d6");
  return { img, pale, w, h };
}
const disc = (put, cx, cy, rx, ry, color) => {
  for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) if ((x / (rx + .3)) ** 2 + (y / (ry + .3)) ** 2 <= 1) put(cx + x, cy + y, color(x / rx, y / ry, x, y));
};
function ditherSky(W, H, ramp, level) {
  const c = sheetOf(W, H), g = c.getContext("2d"), im = g.createImageData(W, H), colors = ramp.map(rgb);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    im.data.set([...colors[clamp(Math.floor(level(x, y) + BAYER[(y & 3) * 4 + (x & 3)]), 0, ramp.length - 1)], 255], (y * W + x) * 4);
  g.putImageData(im, 0, 0);
  return c;
}
function shadow(g, x, y, half, a) {
  half = Math.max(2, Math.round(half)); x = Math.round(x); y = Math.round(y);
  g.globalAlpha = a; g.fillStyle = "#050d12";
  g.fillRect(x - half, y - 1, half * 2, 3); g.fillRect(x - half + 3, y - 2, Math.max(1, half * 2 - 6), 5);
  g.globalAlpha = 1;
}
function turned(g, img, x, y, a, sx = 1, sy = 1) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (a) g.rotate(Math.round(a / Math.PI * 12) * Math.PI / 12);
  if (sx !== 1 || sy !== 1) g.scale(sx, sy);
  g.drawImage(img, -Math.floor(img.width / 2), -Math.floor(img.height / 2));
  g.restore();
}

// ================= Monsoon Elements: straw dummies that fly off and rain back down =================
const STRAW = ["#f4d684", "#e2bd62", "#c99a4a", "#a07036"];
const strawAt = (x, y, side) => STRAW[clamp((side > .45 ? 2 : side > -.35 ? 1 : 0) + ((x * 5 + (y >> 2) * 3) % 4 === 0 ? 1 : 0), 0, 3)];
const HATS = {
  cone: { w: 28, h: 13, paint: put => { for (let y = 0; y < 11; y++) for (let x = -Math.round(y * 1.18); x <= Math.round(y * 1.18); x++) put(14 + x, 1 + y, y === 10 ? "#a07440" : x > y * .5 ? "#c08a48" : (x + y * 2) % 5 === 0 ? "#dcae5c" : "#f6dc98"); } },
  leaf: { w: 26, h: 11, paint: put => { disc(put, 13, 6, 10, 3.4, (x, y, i) => i % 4 === 0 ? "#2f7a4e" : y > .2 ? "#3f9a5c" : "#74c670"); put(13, 1, "#74c670"); put(13, 2, "#74c670"); put(14, 1, "#74c670"); } },
  basket: { w: 20, h: 12, paint: put => { for (let y = 0; y < 9; y++) for (let x = -(5 + (y > 6 ? 2 : y / 4 | 0)); x <= 5 + (y > 6 ? 2 : y / 4 | 0); x++) put(10 + x, 2 + y, (x + y & 1) ? "#8a5a34" : x > 2 ? "#a8733f" : "#c99456"); } },
};
const FACES = [ // eyes, cheeks and mouth on a sack, painted with a brush
  { eyes: [[-3, -1], [-3, 0], [2, -1], [2, 0]], mouth: [[-2, 3], [-1, 4], [0, 4], [1, 3]] },
  { eyes: [[-3, 0], [-2, -1], [2, -1], [3, 0]], mouth: [[-3, 2], [-2, 3], [-1, 3], [0, 3], [1, 3], [2, 2], [0, 4], [-1, 4]] },
  { eyes: [[-3, -1], [-2, 0], [2, 0], [3, -1]], mouth: [[-1, 3], [0, 3], [-1, 4], [0, 4]] },
  { eyes: [[-3, -1], [-3, 0], [3, -1], [3, 0], [-2, -1], [2, -1]], mouth: [[-3, 3], [-2, 2], [-1, 3], [0, 2], [1, 3], [2, 2]] },
];
const KINDS = [
  { torso: 13, fat: 6, arm: 14, cloth: ["#d8434e", "#8f2c44"], hat: "cone", face: 0 },
  { torso: 12, fat: 9, arm: 15, cloth: ["#4bb3a4", "#2b7c80"], hat: "leaf", face: 1, vest: true },
  { torso: 8, fat: 5, arm: 11, cloth: ["#f0a93c", "#b06a24"], hat: "cone", face: 2 },
  { torso: 17, fat: 6, arm: 15, cloth: ["#5f7fc4", "#38497f"], hat: "basket", face: 3, vest: true },
].map(k => {
  const h = k.torso + 37, w = 40, cx = 20, waist = h - 18, top = waist - k.torso, head = top - 5;
  const s = spriteOf(w, h, put => {
    for (let y = h - 12; y < h - 1; y++) for (let x = -1; x <= 1; x++) put(cx + x, y, y % 5 === 0 ? "#5d6b35" : x < 0 ? "#b9c471" : x ? "#6f7d3d" : "#93a051");
    for (let y = waist; y < h - 7; y++) { // straw skirt with a ragged hem
      const half = k.fat + (y - waist) * .45;
      for (let x = -Math.round(half); x <= half; x++) if (y < h - 11 + ((x * 7 % 5) + 5) % 5) put(cx + x, y, strawAt(x, y, x / half));
    }
    for (let x = -k.arm; x <= k.arm; x++) { // arms: straw tied round a bamboo pole
      const far = Math.abs(x) / k.arm, thick = far > .8 ? 2 + (x & 1) : 1;
      for (let y = -thick; y <= thick; y++) if (!(far > .92 && y === 0)) put(cx + x, top + 3 + y, strawAt(y * 3 + x, x, y / 2));
      if (Math.abs(Math.abs(x) - k.arm * .72) < .8) for (let y = -1; y <= 1; y++) put(cx + x, top + 3 + y, k.cloth[1]);
    }
    for (let y = top; y < waist; y++) {
      const half = k.fat - (y === top ? 1.5 : 0) - Math.abs((y - top) / k.torso - .55) * 1.6;
      for (let x = -Math.round(half); x <= half; x++) put(cx + x, y, k.vest && Math.abs(x) > 1 + (y - top) * .12 ? k.cloth[x > half * .3 ? 1 : 0] : strawAt(x, y, x / half));
    }
    for (let x = -k.fat - 1; x <= k.fat + 1; x++) for (let y = 0; y < 3; y++) put(cx + x, waist - 1 + y, k.cloth[y === 2 || x > k.fat * .4 ? 1 : 0]);
    for (let y = 0; y < 6; y++) { put(cx - 3 - (y >> 2), waist + 2 + y, k.cloth[0]); put(cx - 2 - (y >> 2), waist + 2 + y, k.cloth[1]); }
    disc(put, cx, head, 5.6, 5.6, (x, y, i, j) => (i * 3 + j * 5) % 11 === 0 ? "#b08e5a" : x > .4 ? "#b8955f" : x < -.5 && y < 0 ? "#ecd6a4" : "#d9bd86");
    for (let x = -4; x <= 4; x++) put(cx + x, head + 6, x & 1 ? "#8a5a34" : "#b98a52");
    for (const [x, y] of FACES[k.face].eyes) put(cx + x, head + y, "#2a1c24");
    for (const [x, y] of FACES[k.face].mouth) put(cx + x, head + y, "#a8323a");
    put(cx - 4, head + 2, "#e08870"); put(cx + 4, head + 2, "#cf7860");
  });
  const hat = HATS[k.hat], hs = spriteOf(hat.w, hat.h, hat.paint);
  return { ...k, ...s, hatImg: hs, hatY: head - 5 - hs.h / 2 + 3 - h / 2 };
});

const FARMER = [ // our own villager from the Monsoon Elements page, redrawn as text: one letter, one colour
  ".........oo.........", "........ohho........", ".......ohhhHo.......", "......ohhhhHHo......", ".....ohhhhHHHdo.....", "....ohhhhHHHHddo....", "...ohhhhHHHHHHddo...", "..oHHHHHHHHHHddddo..", "...oooSsssssssoo....", ".....oSssssosso.....",
  ".....oSsssssssso....", "......oSssssso......", ".....orrwrrwro......", "....obbrwrrwbbo.....", "....oBbbbbbbbbo.....", "....oBbbbbbbbbo.....", "....oBBbbbbbbbo.....", ".....oBbbbbbbo......", ".....oBBbbbbbo......", ".....oBBbbbbbo......",
  ".....oBBBbbbbo......", ".....oKkkkkkko......", ".....oKkkkkkko......", ".....oKkkookko......", ".....oKkkookko......", ".....oKkkookko......", ".....oKkoookko......", ".....oSso.osso......", "....osssoossso......", ".....ooo..ooo......."];
const FARMER_INK = { o: INK, h: "#fbe3a0", H: "#dcae5c", d: "#a07440", s: "#e0a070", S: "#ac6c48", b: "#4bb3a4", B: "#2b7c80", r: "#d8434e", R: "#8f2c44", w: "#fff0dc", k: "#474c74", K: "#30345a" };
const farmerImg = (() => { const c = sheetOf(20, 30), g = c.getContext("2d"); FARMER.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") { g.fillStyle = FARMER_INK[ch]; g.fillRect(x, y, 1, 1); } })); return c; })();

const GRAVITY = 620, DUMMIES = 12;
const POWER = [[/strike|storm/, 1.3], [/splash/, 1.12], [/fire/, 1], [/water/, .88], [/spark/, .82]];
const village = {
  rain: .12,
  hint: "Pick an effect. Tap anywhere to fire.",
  about: "A river village at night with a farmer and straw dummies. Click to fire the chosen effect, or press Space to aim at a dummy.",
  dummies: [], hats: [], due: [], farmer: { x: 0, y: 0, dir: 1, t: 9 },
  crowd: () => W > 460 ? 6 : W > 300 ? 5 : 3,
  build(oldW, oldBank) {
    scene = makeScene(W, H, bank);
    Object.assign(this.farmer, { x: Math.round(W * (W > 300 ? .12 : .11)), y: bank - 5 });
    for (const d of this.dummies) { d.x *= W / oldW; d.gy += bank - oldBank; d.cy += bank - oldBank; d.land += bank - oldBank; }
  },
  enter() {
    this.dummies.length = this.hats.length = 0;
    this.due = Array.from({ length: this.crowd() }, (_, i) => .15 + i * .2);
  },
  ready: d => d.state === "stand" || d.state === "drop" || d.state === "hop",
  add(x) {
    const kind = pick1(KINDS.filter(k => !this.dummies.some(d => d.kind === k)).concat(pick1(KINDS)));
    const lo = this.farmer.x + 42, hi = W - 18, others = this.dummies.filter(this.ready);
    const gap = p => Math.min(99, ...others.map(d => Math.abs(d.x - p)));
    if (x === undefined) { // a random free place; if it is crowded, the freest of twelve
      const tries = Array.from({ length: 12 }, () => between(lo, hi));
      x = tries.find(p => gap(p) > 34) ?? tries.sort((a, b) => gap(b) - gap(a))[0];
    }
    const gy = Math.round(bank - 13 + Math.random() * 9);
    const d = { kind, x: Math.round(x), gy, land: gy, cy: -kind.h, vx: 0, vy: 40, a: 0, va: 0, state: "drop", t: 0, squash: 0, pale: 0, hat: true, fade: 1, bounced: false };
    this.dummies.push(d);
    return d;
  },
  muzzle(x) {
    const f = this.farmer;
    f.dir = x < f.x ? -1 : 1; f.t = 0;
    return { x: f.x + f.dir * 12, y: f.y - 19 };
  },
  // where to aim: one that stands, or else one in the air, a little ahead of it
  target(i = 0) {
    const near = this.dummies.filter(d => d.state === "stand").sort((a, b) => a.x - b.x), d = near[i % Math.max(1, near.length)];
    if (d) return { x: d.x, y: d.cy + 2, foot: d.gy };
    const f = this.dummies.filter(d => (d.state === "air" || d.state === "drop" || d.state === "hop") && d.x > 4 && d.x < W - 4).sort((a, b) => b.cy - a.cy)[0];
    if (!f) return { x: W * .6, y: bank - 30, foot: bank - 8 };
    const t = Math.hypot(f.x - this.farmer.x, f.cy - bank + 24) / 330 + .13;
    return { x: clamp(f.x + f.vx * t, 8, W - 8), y: clamp(f.cy + f.vy * t + GRAVITY * t * t / 2, 14, f.gy - 18), foot: f.gy };
  },
  hit(x, y, r, e, soft) {
    const power = soft ? .4 : (POWER.find(([rx]) => rx.test(e.id)) ?? [0, 1])[1];
    let struck = 0;
    for (const d of this.dummies) {
      if (d.state === "sink" || d.state === "down") continue;
      const far = Math.max(0, Math.hypot(d.x - x, d.cy - y) - 14);
      if (far > r * 2) continue;
      const p = power * (1 - .3 * far / r), flying = d.state === "air", dir = Math.abs(d.x - x) > 3 ? Math.sign(d.x - x) : pick1([-1, 1, 1]);
      struck++;
      combo.n++; combo.t = 2.6;
      const big = combo.n % 5 === 0;
      say(d.x, Math.max(16, d.cy - 24), String(Math.round((9 + Math.random() * 9) * (1 + p) * (big ? 1.5 : 1))), big ? "#f2c76a" : "#fbeed0", big ? 2 : 1);
      if (flying) say(d.x, Math.max(30, d.cy - 8), "Juggle!", "#8fe0d0");
      d.pale = .09; d.squash = 0;
      burst(d.x, d.cy, [...STRAW, d.kind.cloth[0], STRAW[0]], soft ? 3 : 9, 80 * p);
      if (calm.matches) { d.state = "hop"; d.vx = 0; d.vy = -90; d.va = 0; continue; }
      if (p < .58 && !flying) { d.state = "hop"; d.vx = dir * between(14, 34); d.vy = -150 - 60 * p; d.va = dir * Math.PI * 2 / (2 * -d.vy / GRAVITY); continue; }
      d.state = "air"; d.bounced = false; d.t = 0;
      d.vx = dir * between(70, 165) * p; d.vy = -between(270, 350) * p * (flying ? .85 : 1); d.va = dir * between(5, 13);
      d.land = Math.random() < .35 ? bank + 7 + Math.random() * 8 : d.gy;
      if (d.hat && Math.random() < .75) { d.hat = false; if (this.hats.length < 8) this.hats.push({ s: d.kind.hatImg, x: d.x, y: d.cy + d.kind.hatY, vx: dir * between(10, 60), vy: -between(200, 320) * p, a: 0, va: between(-6, 6), gy: d.gy, t: 0, fade: 1 }); }
      if (!d.replaced) { d.replaced = true; this.due.push(between(.6, 1.5)); }
    }
    return struck;
  },
  thud(x, y, level) {
    burst(x, y, ["#5a4030", "#6d5442", "#6d5442", "#8a6146", "#a88a5c", STRAW[1]], 7, 46);
    play("ui_click", level, .5);
  },
  step(dt) {
    this.farmer.t += dt;
    stepWater(dt);
    this.due = this.due.filter(t => t > 0).map(t => t - dt).filter(t => { if (t > 0) return true; if (this.dummies.length < DUMMIES && this.dummies.filter(this.ready).length < this.crowd()) this.add(); return false; });
    if (this.dummies.filter(this.ready).length + this.due.length < this.crowd()) this.due.push(.3);
    keep(this.dummies, d => {
      const half = d.kind.h / 2;
      d.pale -= dt; d.squash = Math.max(0, d.squash - dt); d.t += dt;
      if (d.state === "stand") return true;
      if (d.state === "down") return d.t < .25 || (d.fade -= dt * 3) > 0;
      if (d.state === "sink") { d.cy += 26 * dt; return d.t < .8; }
      d.vy += GRAVITY * dt; d.x += d.vx * dt; d.cy += d.vy * dt; d.a += d.va * dt;
      if (d.state === "air") {
        if (d.x < -40 || d.x > W + 40) return false;
        const reach = half * Math.abs(Math.cos(d.a)) + 8 * Math.abs(Math.sin(d.a));
        if (d.vy < 0 || d.cy + reach < d.land) return true;
        if (d.land > bank) {
          d.state = "sink"; d.t = 0; d.a = Math.sign(d.a || 1) * Math.PI / 2;
          rings.push({ x: Math.round(d.x), y: Math.round(d.land), t: 0 }, { x: Math.round(d.x), y: Math.round(d.land), t: .3 });
          burst(d.x, d.land - 2, ["#1c4f94", "#2a86c8", "#56c2e4", "#56c2e4", "#b0eef0", "#ffffff"], 12, 90);
          play("water_splash", .45, 1.15);
        } else if (!d.bounced) { d.bounced = true; d.cy = d.land - reach; d.vy *= -.34; d.vx *= .55; d.va *= .5; this.thud(d.x, d.land, .4); }
        else { d.state = "down"; d.t = 0; d.a = Math.sign(d.a || 1) * Math.PI / 2; d.cy = d.land - 7; }
        return true;
      }
      if (d.vy > 0 && d.cy >= d.gy - half) { // on its foot again
        const fell = d.state === "drop";
        Object.assign(d, { state: "stand", cy: d.gy - half, a: 0, va: 0, vx: 0, vy: 0, squash: calm.matches ? 0 : .26, x: clamp(d.x, this.farmer.x + 30, W - 14) });
        this.thud(d.x, d.gy, fell ? .55 : .3);
      }
      return true;
    });
    keep(this.hats, h => {
      if (h.y < h.gy - 2 || h.vy < 0) { h.vy = Math.min(h.vy + 420 * dt, 74); h.x += (h.vx + Math.sin(h.t * 7) * 34 * (h.vy > 0)) * dt; h.y += h.vy * dt; h.a = h.vy < 0 ? h.a + h.va * dt : Math.sin(h.t * 7) * .5; h.t += dt; return true; }
      h.a = 0;
      return (h.fade -= dt * 1.2) > 0;
    });
  },
  back(g, t) { drawVillage(g, t); },
  drawDummy(g, d) {
    const k = d.kind, q = d.squash / .26, wob = q > 0 ? Math.sin(q * Math.PI * 1.5) * .34 * q : 0, sy = 1 - Math.max(0, wob) + Math.max(0, -wob) * .5, sx = 2 - sy;
    if (d.fade < 1) g.globalAlpha = Math.max(0, Math.ceil(d.fade * 4) / 4);
    const y = d.state === "stand" ? d.gy - k.h / 2 * sy : d.cy;
    turned(g, d.pale > 0 ? k.pale : k.img, d.x, y, d.a, sx, sy);
    if (d.hat) { const c = Math.cos(d.a), s = Math.sin(d.a), off = k.hatY * sy; turned(g, d.pale > 0 ? k.hatImg.pale : k.hatImg.img, d.x - s * off, y + c * off, d.a); }
    g.globalAlpha = 1;
  },
  things(g) {
    for (const d of this.dummies) if (d.state !== "sink" && d.land <= bank) { const k = clamp(1 - (d.gy - d.kind.h / 2 - d.cy) / 190, .12, 1); shadow(g, d.x, d.gy, 13 * k * d.fade, .16 + .3 * k * d.fade); }
    const f = this.farmer;
    shadow(g, f.x, f.y, 9, .4);
    this.dummies.sort((a, b) => a.gy - b.gy);
    let shown = false;
    for (const d of this.dummies) { if (!shown && d.gy > f.y) { this.drawFarmer(g); shown = true; } if (d.state !== "sink") this.drawDummy(g, d); }
    if (!shown) this.drawFarmer(g);
    for (const h of this.hats) { g.globalAlpha = Math.ceil(h.fade * 4) / 4; turned(g, h.s.img, h.x, h.y - 4, h.a); }
    g.globalAlpha = 1;
  },
  drawFarmer(g) {
    const f = this.farmer, up = f.t > .6 && now % 1.4 < .7 ? 1 : 0, arm = f.t < .1 ? -1.9 + f.t * 19 : f.t < .4 ? .05 : 1.35;
    g.save();
    g.translate(f.x, f.y); g.scale(f.dir, 1);
    g.drawImage(farmerImg, 0, 21, 20, 9, -10, -9, 20, 9);
    g.drawImage(farmerImg, 0, 0, 20, 21, -10, -30 + up, 20, 21);
    for (const [size, c] of [[5, INK], [3, "#4bb3a4"]]) { g.fillStyle = c; for (let i = 0; i <= 9; i++) g.fillRect(Math.round(2 + Math.cos(arm) * i - size / 2), Math.round(-15 + up + Math.sin(arm) * i - size / 2), size, size); }
    g.fillStyle = "#e0a070"; g.fillRect(Math.round(1 + Math.cos(arm) * 10), Math.round(-16 + up + Math.sin(arm) * 10), 3, 3);
    g.restore();
  },
  over(g, t) {
    drawRiver(g, t);
    for (const d of this.dummies) if (d.land > bank && (d.state === "sink" || d.cy > bank - 40)) {
      g.save(); g.beginPath(); g.rect(-M, -M, W + M * 2, d.land + M); g.clip();
      this.drawDummy(g, d); g.restore();
    }
    drawRain(g);
  },
};

// ================= Zodiac Ritual VFX 3D: light set free from stone climbs up and becomes the constellation =================
// Capricornus: right ascension in hours, declination in degrees. East is left, as seen from the ground.
const GOAT = [[20.30, -12.5], [20.35, -14.8], [20.77, -25.3], [20.86, -26.9], [21.44, -22.4], [21.62, -19.5], [21.78, -16.1], [21.67, -16.7], [21.37, -16.8], [21.10, -17.2]];
const LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 1]];
const LIGHT = ["#bfeee6", "#e8f6ee", "#7fd0c6"];
const lantern = spriteOf(22, 40, put => {
  const stone = (x, y, side) => put(11 + x, y, side > .5 ? "#1b2029" : side < -.55 ? "#454e5b" : (x * 7 + y * 5) % 13 === 0 ? "#242a34" : "#303742");
  for (let y = 36; y < 39; y++) for (let x = -8; x <= 8; x++) stone(x, y, x / 8);
  for (let y = 24; y < 36; y++) { const h = 4 + (y > 32 ? 2 : 0); for (let x = -h; x <= h; x++) stone(x, y, x / h); }
  for (let y = 21; y < 24; y++) for (let x = -7; x <= 7; x++) stone(x, y, x / 7);
  for (let y = 9; y < 21; y++) for (let x = -6; x <= 6; x++) stone(x, y, x / 6);
  for (let y = 2; y < 9; y++) { const h = 1 + (y - 2) * 1.25; for (let x = -Math.round(h); x <= h; x++) stone(x, y, x / h); }
  for (const [x, y] of [[0, -3], [0, -2], [-1, -1], [0, -1], [1, -1], [-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0], [-1, 1], [0, 1], [1, 1], [0, 2], [0, 3]]) put(11 + x, 15 + y, Math.abs(x) + Math.abs(y) < 2 ? "#a79a74" : "#6f6a55");
}, "#0a0d13");
const summit = {
  rain: 0, quiet: true,
  hint: "Tap a stone lantern to set its light free.",
  about: "A mountain top at night with a ring of standing stones and small stone lanterns. Click a lantern or press Space to call the ritual. Broken lanterns fill the Capricorn stars above.",
  posts: [], shards: [], stars: [], done: 0,
  build() {
    const horizon = bank - 34, rnd = random(5), wide = W > 300;
    this.sky = ditherSky(W, H, ["#04060a", "#060a10", "#090f17", "#0d1620", "#13202b", "#1b2c36"], (x, y) => {
      const v = Math.min(1, y / horizon), band = Math.exp(-((((x - W * .5) * .45 + (y - horizon * .45)) / 26) ** 2)) * (.7 + Math.sin(x * .09 + y * .05) * .35);
      return v ** 2.2 * 4.6 + band * 1.25;
    });
    const g = this.sky.getContext("2d"), box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    for (const [base, tall, c, edge] of [[horizon + 2, 26, "#0f1a23", "#182833"], [horizon + 8, 15, "#0b131b", "#13202a"]]) { // far peaks over a sea of cloud
      const a = rnd() * 9, b = rnd() * 9;
      for (let x = 0; x < W; x++) { const h = tall * (.35 + .65 * Math.abs(Math.sin(x * .021 + a)) * Math.abs(Math.cos(x * .013 + b))) + Math.abs(Math.sin(x * .17)) * 3; box(x, base - h, 1, h + 8, c); box(x, base - h, 1, 1 + (x % 3 ? 0 : 2), edge); }
    }
    for (let y = 0; y < 12; y++) for (let x = 0; x < W; x++) if (Math.sin(x * .05 + y * .6) * .3 + y / 12 > BAYER[(y & 3) * 4 + (x & 3)] * 1.1) box(x, horizon + y, 1, 1, y > 6 ? "#1a2a33" : "#15232c");
    // the ritual ground: flagstones in rings, seen low
    this.mid = { x: W / 2, y: bank + 2, rx: W * (wide ? .47 : .62), ry: 25 };
    for (let y = bank - 24; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - this.mid.x) / this.mid.rx, dy = (y - this.mid.y) / this.mid.ry, d = Math.hypot(dx, dy), ring = d * 4 % 1, turn = (Math.atan2(dy, dx) / Math.PI * (6 + Math.floor(d * 4) * 3) + 20) % 1;
      if (d > 1.12 && y < bank - 14) continue;
      const seam = ring < .07 || turn < .05, n = Math.sin(x * 1.7 + y * 3.1) + Math.sin(x * .37 - y * .8);
      box(x, y, 1, 1, d > 1.02 ? n > .9 ? "#10171c" : "#0b1116" : seam ? "#0a0e13" : ring < .16 ? "#29323b" : n > 1.1 ? "#232b33" : "#1a2128");
    }
    const stone = (x, y, w, h, dark) => { // a standing stone, lit a little from the sky
      const lean = (rnd() - .5) * 5, cut = rnd() * 4;
      for (let j = 0; j < h; j++) { const k = j / h, half = w / 2 * (1 - Math.max(0, k - .78) * 1.6) + Math.sin(j * .16 + cut) * 1.3; for (let i = -Math.round(half); i <= half; i++) box(x + i + lean * k, y - j, 1, 1, i < -half * .55 ? dark ? "#141b22" : "#38434e" : i > half * .4 ? "#0c1117" : (i * 5 + j * 3 + (cut * 9 | 0)) % 17 === 0 ? "#151b22" : dark ? "#0e141a" : "#222a33"); }
    };
    const ring = wide ? 9 : 5;
    for (let i = 0; i < ring; i++) { const k = i / (ring - 1) * 2 - 1, x = this.mid.x + k * this.mid.rx * .93; stone(x, bank - 18 + k * k * 9, 13 + rnd() * 5, 36 + rnd() * 15 + k * k * 12, false); }
    this.front = sheetOf(W, H);
    const f = this.front.getContext("2d");
    for (const [x, w, h] of [[-2, 34, 74], [W + 3, 38, 88]]) for (let j = 0; j < h; j++) { const half = w / 2 * (1 - Math.max(0, j / h - .8) * 1.7) + Math.sin(j * .4) * .8; f.fillStyle = "#05080c"; f.fillRect(Math.round(x - half), H - j - Math.round((H - bank) * .35), Math.round(half * 2), 1); }
    f.fillStyle = "#05080c"; for (const x of [0, W - 20]) f.fillRect(x, H - Math.round((H - bank) * .35), 20, H);
    // stars turn slowly round a point near the top
    this.field = Array.from({ length: Math.round(W * horizon / 210) }, () => ({ r: Math.sqrt(rnd()) * Math.hypot(W, horizon) * .75, a: rnd() * 7, b: rnd() ** 3, p: rnd() * 7 }));
    this.horizon = horizon;
    // the constellation has its own quiet place in the sky
    const size = Math.min(wide ? W * .36 : W * .66, 150), left = W * .5 - size / 2, topY = wide ? 14 : Math.min(74, horizon * .34), k = size / 21.2;
    this.slots = GOAT.map(([ra, dec]) => ({ x: Math.round(left + (21.78 - ra) * 15 * Math.cos(.34) * k * .96), y: Math.round(topY + (-12.5 - dec) * k * (wide ? .82 : 1)) }));
    const xs = wide ? [.2, .35, .5, .65, .8] : [.2, .5, .8], ys = wide ? [0, -9, 6, -9, 0] : [-4, 5, -4];
    this.places = xs.map((x, i) => ({ x: Math.round(W * x), y: bank + ys[i] }));
    this.posts.length = Math.min(this.posts.length, this.places.length);
    this.posts.forEach((p, i) => Object.assign(p, this.places[i]));
  },
  enter() {
    this.shards.length = 0; this.done = 0; this.stars = GOAT.map(() => 0); this.given = 0;
    this.posts = this.places.map((p, i) => ({ ...p, state: "rise", t: -.12 * i, crack: 0 }));
    this.count();
  },
  count() {
    const n = this.stars.filter(Boolean).length;
    showCount(n, this.done ? "Capricorn" : `of ${GOAT.length} stars`, n > 0);
  },
  target(i = 0) {
    const up = this.posts.filter(p => p.state === "stand"), p = up[i * 2 % Math.max(1, up.length)] ?? this.places[i % this.places.length];
    return { x: p.x, y: p.y - 60, foot: p.y };
  },
  muzzle: () => null,
  hit(x, y, r, e, soft) {
    let struck = 0;
    const near = this.posts.filter(p => p.state === "stand" && Math.abs(p.x - x) < (W > 300 ? 76 : 50) && Math.abs(p.y - 45 - y) < 95).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
    for (const p of soft ? near.slice(0, 1) : near) {
      struck++;
      p.crack += soft ? 1 : 3;
      if (p.crack < 3) { burst(p.x, p.y - 24, ["#1b2029", "#1b2029", "#303742", "#454e5b", "#7fd0c6", "#7fd0c6"], 3, 30); play("ui_click", .3, .55); continue; }
      p.state = "gone"; p.t = 0;
      play("ui_click", .5, .42);
      burst(p.x, p.y - 20, ["#1b2029", "#1b2029", "#242a34", "#303742", "#303742", "#454e5b"], 12, 60);
      const star = this.given < GOAT.length && !this.done ? this.given++ : -1;
      for (let i = 0; i < (lean ? 6 : 11) && this.shards.length < 90; i++) {
        const a = Math.random() * 7;
        this.shards.push({ x: p.x, y: p.y - 25, ox: p.x + Math.cos(a) * between(6, 22), oy: p.y - 30 + Math.sin(a) * between(4, 18), t: 0, hang: .5 + Math.random() * .5, star: i ? -1 : star, c: pick1(LIGHT), way: (Math.random() - .5) * 60, s: Math.random() < .4 });
      }
    }
    return struck;
  },
  step(dt) {
    for (const p of this.posts) {
      p.t += dt;
      if (p.state === "rise" && p.t > 1) p.state = "stand";
      if (p.state === "gone" && p.t > 1.5 && !this.done && this.given < GOAT.length) Object.assign(p, { state: "rise", t: 0, crack: 0 });
    }
    keep(this.shards, s => {
      s.t += dt;
      if (s.t < s.hang) { const k = 1 - (1 - s.t / s.hang) ** 3; s.x += (s.ox - s.x) * k * .3; s.y += (s.oy - s.y) * k * .3; return true; }
      const life = s.star < 0 ? 1.7 : 2, k = (s.t - s.hang) / life;
      if (s.fromX === undefined) { s.fromX = s.x; s.fromY = s.y; }
      if (k >= 1) {
        if (s.star >= 0) { this.stars[s.star] = .01; play("ui_click", .16, 2.3); this.count(); if (this.stars.every(Boolean)) { this.done = .01; this.count(); } }
        return false;
      }
      const e = k * k * (3 - 2 * k), to = s.star >= 0 ? this.slots[s.star] : { x: s.fromX + s.way, y: s.fromY - 85 };
      s.x = s.fromX + (to.x - s.fromX) * e + Math.sin(k * Math.PI) * s.way * .5; s.y = s.fromY + (to.y - s.fromY) * e;
      s.a = s.star >= 0 ? 1 : 1 - k;
      return true;
    });
    this.stars = this.stars.map(v => v && v + dt);
    if (this.done) { this.done += dt; if (this.done > 8) { this.stars.fill(0); this.given = 0; this.done = 0; this.count(); } }
  },
  back(g, t) {
    g.drawImage(this.sky, 0, 0);
    const px = W * .5, py = -10, turn = t * .006;
    for (const s of this.field) {
      const a = s.a + turn, x = px + Math.cos(a) * s.r, y = py + Math.sin(a) * s.r * .8;
      if (y < 0 || y > this.horizon - 22 || x < 0 || x > W) continue;
      g.globalAlpha = .25 + s.b * .6 + Math.sin(t * .9 + s.p) * .1; g.fillStyle = s.b > .6 ? "#d8d2b8" : "#7f9299";
      g.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    // engraved rings light up as the sign fills
    const full = this.stars.filter(Boolean).length / GOAT.length, m = this.mid;
    g.fillStyle = "#7fd0c6";
    for (const [k, q] of [[.98, 1], [.74, .7], [.49, .45]]) { const n = Math.round(m.rx * k * 2.2); g.globalAlpha = .07 + full * .3 * q + (this.done ? .2 : 0); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, y = m.y + Math.sin(a) * m.ry * k; if (y < H) g.fillRect(Math.round(m.x + Math.cos(a) * m.rx * k), Math.round(y), 1, 1); } }
    // stars set free so far, and faint places for the rest
    const out = this.done > 6.8 ? Math.max(0, (8 - this.done) / 1.2) : 1;
    this.slots.forEach((s, i) => { g.globalAlpha = this.stars[i] ? out : .28; g.fillStyle = this.stars[i] ? "#f6f1dc" : "#6b7f86"; g.fillRect(s.x, s.y, 1, 1); if (this.stars[i]) { g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); } });
    if (this.done) {
      g.fillStyle = "#bfeee6";
      LINES.forEach(([a, b], i) => {
        const k = clamp((this.done - .3 - i * .22) / .5, 0, 1), p = this.slots[a], q = this.slots[b], n = Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y));
        g.globalAlpha = .6 * out;
        for (let j = 2; j < n * k - 1; j++) g.fillRect(Math.round(p.x + (q.x - p.x) * j / n), Math.round(p.y + (q.y - p.y) * j / n), 1, 1);
      });
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "lighter";
    this.slots.forEach((s, i) => { if (this.stars[i]) glowAt(g, s.x, s.y, 9 + (this.done ? 5 : 0) + 10 * Math.max(0, 1 - this.stars[i] * 1.5), "#8fdcd2", out * (.55 + Math.sin(t * 1.4 + i) * .12)); });
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  },
  things(g, t) {
    for (const p of [...this.posts].sort((a, b) => a.y - b.y)) {
      if (p.state === "gone") continue;
      const up = p.state === "rise" ? clamp(p.t, 0, 1) : 1, show = Math.round(38 * (1 - (1 - up) ** 3));
      if (!show) continue;
      shadow(g, p.x, p.y, 10, .45);
      g.drawImage(lantern.img, 0, 0, 22, show, p.x - 11, p.y - show, 22, show);
      if (p.crack) { g.fillStyle = "#9fe6dc"; for (let i = 0; i < p.crack * 6; i++) g.fillRect(p.x - 4 + (i * 5 % 9), p.y - 34 + i * 2, 1, 2); }
      if (up === 1) { g.globalCompositeOperation = "lighter"; glowAt(g, p.x, p.y - 25, 13 + p.crack * 3, "#a08f5c", .5 + Math.sin(t * 1.2 + p.x) * .1); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
    }
  },
  over(g) {
    g.drawImage(this.front, 0, 0);
    g.globalCompositeOperation = "lighter";
    for (const s of this.shards) { const a = s.a ?? 1; glowAt(g, s.x, s.y, s.star >= 0 ? 11 : 6, "#7fd0c6", .6 * a); }
    g.globalCompositeOperation = "source-over";
    for (const s of this.shards) { g.globalAlpha = s.a ?? 1; g.fillStyle = s.c; const w = s.star >= 0 || s.s ? 2 : 1; g.fillRect(Math.round(s.x), Math.round(s.y), w, w); }
    g.globalAlpha = 1;
  },
};

// ================= Prehistoric Pixel Art Pack: drop meat on the plain and see who gets it =================
const meatImg = spriteOf(20, 14, put => {
  for (let x = 1; x < 6; x++) { put(x + 12, 5 + (x >> 2), "#f3e6c8"); put(x + 12, 6 + (x >> 2), "#cdb88e"); }
  put(18, 5, "#f3e6c8"); put(18, 8, "#f3e6c8"); put(17, 8, "#cdb88e");
  disc(put, 8, 7, 6.4, 4.6, (x, y) => y > .5 ? "#6f2420" : x < -.3 && y < 0 ? "#e8806a" : Math.abs(x + y) < .14 ? "#f0b49a" : "#b8433a");
}, "#24121a");
const boneImg = spriteOf(20, 10, put => { for (let x = 5; x < 16; x++) { put(x, 4, "#f3e6c8"); put(x, 5, "#cdb88e"); } for (const x of [3, 4, 16, 17]) for (const y of [3, 6]) put(x, y, "#f3e6c8"); }, "#24121a");
const MOUTH = { velociraptor: 42, dire_wolf: 42, spear_hunter: 15 };  // from the feet to where it eats
const EATERS = ["velociraptor", "dire_wolf"];
const plain = {
  rain: 0,
  hint: "Tap the ground to drop meat. Tap an animal for its next move.",
  about: "A plain with a volcano at sunset, prehistoric animals and a spear hunter. Click the ground or press Space to drop meat. Click an animal to see its next move.",
  beasts: [], meat: [], set: false, bubbles: [],
  crowd: () => W > 300 ? 3 : 2,
  spec: id => cast.items.find(s => s.id === id),
  build(oldW, oldBank) {
    const horizon = bank - 40, rnd = random(3), wide = W > 300;
    const peak = { x: W * (wide ? .7 : .66), y: Math.round(horizon - Math.min(74, horizon * .5)) };
    this.sky = ditherSky(W, H, ["#1c1424", "#33182c", "#571f31", "#863032", "#b54d35", "#d97a42", "#efae62", "#f7d48e"], (x, y) => Math.min(1, y / horizon) ** 1.7 * 5.6 + Math.exp(-Math.hypot((x - W * .3) * .8, (y - horizon) * 1.5) / 40) * 2.4);
    const g = this.sky.getContext("2d"), box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    for (let i = 0; i < 7; i++) { const cx = rnd() * W, cy = 12 + rnd() * horizon * .5, len = 30 + rnd() * 50; for (let y = -3; y <= 3; y++) for (let x = -len; x < len; x++) if (1 - Math.abs(x / len) ** 1.4 - Math.abs(y / 3.6) > BAYER[(y + 4 & 3) * 4 + (Math.round(cx + x) & 3)]) box(cx + x, cy + y, 1, 1, y > 0 ? "#c8603a" : "#6d2834"); }
    disc((x, y, c) => box(x, y, 1, 1, c), Math.round(W * .3), horizon - 7, 13, 13, () => "#fdeab4");
    for (let x = 0; x < W; x++) { // volcano, then nearer hills
      const d = Math.abs(x - peak.x), h = Math.max(0, horizon - peak.y - Math.max(0, d - 8) ** .86 * 1.05) + Math.sin(x * .5) * 1.2 * (d > 9);
      if (h > 1) { box(x, horizon - h, 1, h + 4, x < peak.x - 3 ? "#5b2a38" : "#432030"); if (d > 8 && x % 3) box(x, horizon - h, 1, 1, "#7f3b3f"); }
      const n = 8 + Math.sin(x * .03 + 1) * 5 + Math.sin(x * .11) * 2; box(x, horizon - n, 1, n + 6, "#3a1f2e"); box(x, horizon - n, 1, 1, "#6a333b");
    }
    for (const [dx, len, bend] of [[-5, .62, -.55], [2, .8, .22], [6, .5, .7]]) for (let i = 0; i < (horizon - peak.y) * len; i++) { const x = peak.x + dx + i * bend + Math.sin(i * .5) * 1.4; box(x, peak.y + 2 + i, i < 8 ? 3 : 2, 1, i < 12 ? "#ffcf6a" : i % 5 ? "#ee6a34" : "#c23d2a"); }
    this.peak = peak;
    const fern = (x, y, tall, c, hi, g2 = g) => { // tree fern: ringed trunk, wide crown
      for (let i = 0; i < tall; i++) { g2.fillStyle = i % 3 ? c : hi; g2.fillRect(Math.round(x + Math.sin(i * .06) * 3) - 1, y - i, 3, 1); }
      const tx = x + Math.sin(tall * .06) * 3, ty = y - tall;
      for (const [dir, up, len] of [[-1, .7, 24], [1, .7, 24], [-1, .15, 22], [1, .15, 22], [-1, 1.5, 16], [1, 1.5, 16]]) for (let i = 0; i < len; i++) { const k = i / len, fx = tx + dir * i, fy = ty - up * i + k * k * len * .95; g2.fillStyle = c; g2.fillRect(Math.round(fx), Math.round(fy) - 2, 1, Math.round(2 + 5 * Math.sin(Math.PI * Math.min(1, k + .15)))); g2.fillStyle = hi; g2.fillRect(Math.round(fx), Math.round(fy) - 1, 1, 1); }
    };
    for (let y = horizon; y < H; y++) for (let x = 0; x < W; x++) { // the plain, lighter far away
      const k = (y - horizon) / (H - horizon), n = Math.sin(x * .21 / (k + .3) + y * 1.3) + Math.sin(x * .07 - y * .5);
      box(x, y, 1, 1, k < .1 ? n > .3 ? "#8a5a3a" : "#75492f" : k < .3 ? n > 1 ? "#7a5836" : n < -1 ? "#4f3c26" : "#64492e" : n > 1.2 ? "#6b5432" : n < -1.2 ? "#3c3220" : "#524228");
    }
    fern(W * (wide ? .46 : .08), horizon + 4, 38, "#33222c", "#5a333a"); fern(W * (wide ? .53 : .93), horizon + 3, 28, "#33222c", "#5a333a"); fern(W * .97, horizon + 6, 46, "#2c1f28", "#533039");
    for (let i = 0; i < W * .9; i++) { const y = horizon + 3 + rnd() ** 1.4 * (H - horizon), x = rnd() * W, h = 2 + (y - horizon) * .07; box(x, y - h, 1, h, rnd() < .35 ? "#a88644" : "#6f6a35"); box(x + 1, y - h + 1, 1, h - 1, "#565a30"); }
    // a tar pool in front, where bubbles come up
    this.pool = { x: W * (wide ? .8 : .74), y: bank + 15, rx: wide ? 62 : 40, ry: 7 };
    const p = this.pool;
    disc((x, y, c) => box(x, y, 1, 1, c), Math.round(p.x), p.y, p.rx + 4, p.ry + 2, () => "#3a2c1c");
    disc((x, y, c) => box(x, y, 1, 1, c), Math.round(p.x), p.y, p.rx, p.ry, (x, y, i, j) => y < -.55 ? "#0e0b12" : (j === -2 && i % 17 < 9) || (j === 2 && i % 23 < 7) ? "#5a3340" : "#17111a");
    for (const [x, y] of [[p.x - p.rx - 12, p.y - 4]]) for (let i = 0; i < 6; i++) { box(x + i * 4, y - 7 + Math.abs(i - 2.5), 1, 8 - Math.abs(i - 2.5), "#e6d6b0"); box(x + i * 4 + 1, y - 7 + Math.abs(i - 2.5), 1, 2, "#a8946c"); } // old ribs
    this.front = sheetOf(W, H);
    const f = this.front.getContext("2d");
    for (const [cx, dir] of [[-2, 1], [W + 2, -1]]) for (let b = 0; b < 6; b++) for (let i = 0; i < 40 - b * 3; i++) { const k = i / 40, x = cx + dir * i * (.35 + b * .16), y = H - (H - bank) * .3 - i * (1.35 - b * .2) + k * k * 24; f.fillStyle = "#160d16"; f.fillRect(Math.round(x), Math.round(y) - 1, 1, Math.round(2 + 6 * (1 - k))); }
    for (const c of this.beasts) { c.x *= W / oldW; c.home = c.x; c.y += bank - oldBank; }
    for (const m of this.meat) { m.x *= W / oldW; m.gy += bank - oldBank; m.y += bank - oldBank; }
  },
  enter() {
    this.meat.length = this.beasts.length = 0; this.set = false;
  },
  furnish() { // needs the pictures
    this.set = true;
    const wide = W > 300, put = (id, x, dy) => { const s = this.spec(id); if (s?.img) this.beasts.push(this.make(s, W * x, bank + dy)); };
    put("hide_tent", wide ? .09 : .13, -20); put("ground_fern", wide ? .62 : .92, -18); if (wide) { put("conifer_sapling", .33, -21); put("bell_flower", .47, -20); put("sunburst_daisy", .94, -13); }
    const man = this.spec("spear_hunter"); if (man?.img) this.beasts.push(Object.assign(this.make(man, W * (wide ? .22 : .34), bank - 2), { base: W * (wide ? .22 : .34) }));
    [["velociraptor", wide ? .45 : .62], ["dire_wolf", .86], ["triceratops", .68]].slice(0, this.crowd()).forEach(([id, x], i) => this.call(this.spec(id), W * x, i === 0));
  },
  make: (spec, x, y) => ({ spec, x: Math.round(x), y: Math.round(y), home: x, dir: 1, anim: spec.anims.stand ? "stand" : "idle", t: Math.random() * 2, state: "idle", timer: 1 + Math.random() * 2, fade: spec.health ? 1 : 0, shy: 0 }),
  call(spec, x, near) {
    if (!spec?.img) return;
    const c = this.make(spec, near ? x + 60 : x > W / 2 ? W + 60 : -60, bank - 6 + (this.beasts.length * 5) % 13);
    c.home = x; c.state = "go";
    this.beasts.push(c);
  },
  pick(spec) { // a button in the bar: call it in, or show its next move
    const there = this.beasts.find(c => c.spec === spec && !c.leaving);
    if (!spec.health) {
      const props = this.beasts.filter(c => !c.spec.health);
      if (props.length > 7) this.beasts.splice(this.beasts.indexOf(props[0]), 1);
      this.beasts.push(this.make(spec, between(W * .1, W * .92), bank - between(8, 21)));
    } else if (there) this.nextMove(there);
    else {
      const wild = this.beasts.filter(c => c.spec.health && c.spec.id !== "spear_hunter" && !c.leaving);
      if (wild.length >= this.crowd() && spec.id !== "spear_hunter") Object.assign(wild[0], { leaving: true, state: "go", home: W + 95 });
      this.call(spec, between(W * .4, W * .8));
    }
  },
  nextMove(c) {
    const names = Object.keys(c.spec.anims).filter(n => n !== "breathe");
    c.move = ((c.move ?? 0) + 1) % names.length;
    this.act(c, names[c.move]);
    say(c.x, c.y - c.spec.h * .8, c.anim.replace(/(\d)/, " $1"), "#ffd98a");
  },
  act(c, name) { if (!c.spec.anims[name]) name = "alert" in c.spec.anims ? "alert" : "attack1"; c.state = "act"; c.anim = name; c.t = 0; c.fade = 1; },
  tap(x, y) {
    const over = this.beasts.filter(c => c.spec.health && Math.abs(c.x - x) < c.spec.w * .3 && y < c.y + 3 && y > c.y - c.spec.h * .75).sort((a, b) => b.y - a.y)[0]; // the one in front
    if (over) this.nextMove(over); else this.drop(x, y);
  },
  drop(x, y) {
    if (this.meat.length > 3) this.meat.shift();
    const gy = Math.round(clamp(y, bank - 9, bank + 7));
    this.meat.push({ x: Math.round(clamp(x, 26, W - 26)), y: Math.min(y, gy - 24), gy, vy: 0, left: 1, t: 0, down: false });
  },
  target(i = 0) { return { x: W * [.5, .66, .4, .78][i % 4], y: bank - 70, foot: bank }; },
  muzzle: () => null,
  hit: () => 0,
  show(i) { // the automatic show for this pack; 0 ends it
    if (!this.set) return .4;
    const beast = id => this.beasts.find(c => c.spec.id === id);
    if (i === 0 || i === 2) { this.drop(W * (i ? .7 : .52), bank - 80); return 5.5; }
    const c = beast(i === 1 ? "dire_wolf" : "triceratops") ?? beast("velociraptor");
    if (i > 3 || !c) return 0;
    this.act(c, i === 1 ? "howl" : "attack2"); return 2.6;
  },
  step(dt) {
    if (!this.set && cast.done) this.furnish();
    for (const m of this.meat) if (!m.down) { m.vy += 520 * dt; m.y += m.vy * dt; if (m.y >= m.gy) { m.y = m.gy; m.down = true; burst(m.x, m.gy, ["#524228", "#524228", "#6b5432", "#6b5432", "#8a5a3a", "#a88644"], 8, 50); play("ui_click", .5, .5); for (const c of this.beasts) if (c.spec.health && c.state !== "act") c.timer = between(.1, .5); } } else m.t += m.left <= 0 ? dt : 0;
    keep(this.meat, m => m.t < 2);
    const food = this.meat.filter(m => m.down && m.left > 0);
    for (const c of this.beasts) this.live(c, dt, food);
    keep(this.beasts, c => !(c.leaving && c.x > W + 85));
    if (Math.random() < dt * 1.4 && this.bubbles.length < 6) this.bubbles.push({ x: Math.round(this.pool.x + between(-.7, .7) * this.pool.rx), y: Math.round(this.pool.y + between(-3, 3)), t: 0 });
    keep(this.bubbles, b => (b.t += dt) < 1.1);
  },
  live(c, dt, food) {
    const s = c.spec, a = s.anims[c.anim], long = a.frames / a.fps, id = s.id;
    c.t += dt; c.shy = Math.max(0, c.shy - dt);
    if (!s.health) { c.fade = Math.min(1, c.fade + dt * 4); return; }
    if (c.anim === "death" && c.state === "act") { // lies still, fades, and another one walks in
      if (c.t > long + 1.2 && (c.fade -= dt * 1.6) <= 0) Object.assign(c, { fade: 1, after: null, home: c.base ?? clamp(c.x, W * .4, W * .85), x: c.base ? -60 : W + 70, state: "go" });
      return;
    }
    if (c.state === "act") { if (c.t >= long * (a.loop ? 2 : 1)) { c.state = "idle"; this.stand(c); c.timer = .3; if (c.after) { c.after(); c.after = null; } } return; }
    if (c.leaving) { this.walk(c, dt); return; }
    const beasts = this.beasts.filter(o => o !== c && EATERS.includes(o.spec.id) && !o.leaving), m = food.reduce((b, f) => !b || Math.abs(f.x - c.x) < Math.abs(b.x - c.x) ? f : b, null);
    if (id === "spear_hunter") {
      const close = beasts.find(o => Math.abs(o.x - c.x) < 62 && o.state !== "act");
      if (close && Math.abs(c.x - c.base) > 12) { c.home = c.base; c.state = "go"; c.flee = true; }
      else if (m && !c.flee && beasts.every(o => Math.abs(o.x - m.x) > 74 || o.shy)) { const at = m.x - MOUTH[id]; if (Math.abs(c.x - at) > 3) { c.home = at; c.state = "go"; } else { this.eat(c, m, 1, dt, .5); return; } }
    } else if (EATERS.includes(id) && m && !c.shy) {
      if (c.state === "idle" && c.anim !== "eat" && (c.timer -= dt) > 0) return;
      const rival = beasts.find(o => !o.shy && Math.abs(o.x - m.x) < 66 && o.state !== "go");
      c.side = rival ? -Math.sign(rival.x - m.x) || 1 : c.side && c.on === m ? c.side : Math.sign(c.x - m.x) || 1;
      c.on = m;
      const at = m.x + c.side * MOUTH[id];
      if (Math.abs(c.x - at) > 3) { c.home = at; c.state = "go"; c.hungry = true; }
      else if (rival && rival.state === "idle" && !(m.fought > 1)) { // squabble: both threaten, one gives way
        m.fought = (m.fought ?? 0) + 1;
        const loser = Math.random() < .5 ? c : rival;
        for (const o of [c, rival]) { o.dir = Math.sign(m.x - o.x) || 1; this.act(o, pick1(["attack1", "attack2"])); }
        say(m.x, m.gy - 62, "Mine!", "#ffd98a");
        loser.after = () => { loser.shy = 3; loser.home = clamp(loser.x + Math.sign(loser.x - m.x) * 84, 40, W - 40); loser.state = "go"; };
        (loser === c ? rival : c).after = () => { if (Math.random() < .6) this.act(loser === c ? rival : c, "howl"); };
        return;
      } else { this.eat(c, m, -c.side, dt, .3); return; }
    } else if (id === "triceratops" && m && !c.warned && Math.abs(m.x - c.x) < 90) { c.warned = true; c.dir = Math.sign(m.x - c.x) || 1; this.act(c, "alert"); c.after = () => { c.home = m.x > W * .6 ? m.x - 125 : m.x + 125; c.state = "go"; }; return; }
    if (!m) c.warned = false;
    if (c.state === "go") { this.walk(c, dt); return; }
    if (c.anim === "eat") this.stand(c);
    if ((c.timer -= dt) > 0) return;
    c.timer = between(2, 5);
    if (id !== "spear_hunter" && Math.random() < .5) { c.home = clamp(c.x + between(-70, 70), W * .34, W * .93); c.state = "go"; }
    else this.act(c, pick1(["alert", "sniff", "howl", "attack1", "eat", "act"].filter(n => s.anims[n])));
  },
  stand(c) { if (c.anim !== "stand") { c.anim = "stand"; c.t = 0; } },
  eat(c, m, dir, dt, speed) { c.dir = dir; c.state = "idle"; if (c.anim !== "eat") { c.anim = "eat"; c.t = 0; } if (c.t > c.spec.anims.eat.frames / c.spec.anims.eat.fps) c.t = 0; m.left -= dt * speed; if (m.left <= 0) { this.stand(c); c.timer = 1.2; } },
  walk(c, dt) {
    const d = c.home - c.x, run = c.hungry || c.flee || c.leaving || Math.abs(d) > 60, pace = c.spec.id === "spear_hunter" && !c.flee ? 26 : run ? 96 : 32, name = pace > 40 ? "run" : "walk";
    if (Math.abs(d) > 1) c.dir = Math.sign(d);
    if (c.anim !== name) { c.anim = name; c.t = 0; }
    c.x += Math.sign(d) * Math.min(Math.abs(d), pace * dt);
    if (Math.abs(d) < 1.5) { c.state = "idle"; c.hungry = c.flee = false; c.timer = between(.2, 1.4); this.stand(c); }
  },
  back(g, t) {
    g.drawImage(this.sky, 0, 0);
    const p = this.peak;
    for (let i = 0; i < 16; i++) { // smoke from the crater, lit from below
      const k = (t * .05 + i / 16) % 1, w = 5 + k * 24, x = p.x + Math.sin(k * 5 + i) * 5 + k * 46, y = p.y - 4 - k * 64;
      g.globalAlpha = .62 * (1 - k); g.fillStyle = k < .16 ? "#c8603a" : k < .4 ? "#6d3440" : "#43253a";
      g.fillRect(Math.round(x - w / 2), Math.round(y - w * .3), Math.round(w), Math.round(w * .6)); g.fillRect(Math.round(x - w * .3), Math.round(y - w * .45), Math.round(w * .6), Math.round(w * .9));
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "lighter";
    glowAt(g, p.x, p.y, 34, "#ff7a34", .8 + Math.sin(t * 1.3) * .12);
    glowAt(g, W * .3, bank - 47, 60, "#ffb060", .5);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    if (!calm.matches) for (let i = 0; i < 14; i++) { const k = (t * (.05 + i % 3 * .02) + i * .37) % 1; g.globalAlpha = .8 * Math.sin(k * Math.PI); g.fillStyle = i % 2 ? "#ffb35c" : "#ee6a34"; g.fillRect(Math.round((i * 61.7 + k * 40 + Math.sin(k * 9 + i) * 6) % W), Math.round(bank - k * bank * .8), 1, 1); }
    g.globalAlpha = 1;
    for (const b of this.bubbles) { const r = b.t < .8 ? 1 + b.t * 3 | 0 : 4; g.fillStyle = b.t < .8 ? "#2c2030" : "#5a3340"; g.fillRect(b.x - r, b.y - (b.t < .8 ? r : 0), r * 2, b.t < .8 ? r : 1); if (b.t < .8) { g.fillStyle = "#8a5560"; g.fillRect(b.x - r + 1, b.y - r, 1, 1); } }
  },
  things(g) {
    const all = [...this.beasts, ...this.meat.map(m => ({ m, y: m.gy + (m.down ? 1 : 30) }))].sort((a, b) => a.y - b.y);
    for (const c of all) {
      if (!c.m) { drawCreature(g, c); continue; }
      const m = c.m, bone = m.left <= .12;
      shadow(g, m.x, m.gy, m.down ? 8 : 4, .4);
      if (bone) { g.globalAlpha = Math.max(0, 1 - m.t / 2); g.drawImage(boneImg.img, m.x - 10, Math.round(m.y) - 8); g.globalAlpha = 1; } else { const w = 20, k = m.left > .6 ? 0 : m.left > .35 ? 4 : 7; g.drawImage(meatImg.img, k, 0, w - k, 14, m.x - 10 + k, Math.round(m.y) - 12, w - k, 14); }
    }
  },
  over(g) { g.drawImage(this.front, 0, 0); },
};
const STAGES = { monsoon: village, zodiac: summit, prehistoric: plain };
