"use strict";
// The village by the river. Everything in this file is drawn by code for this page and is not part of any pack.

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

const STAGES = { monsoon: village };
