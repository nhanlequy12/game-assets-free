"use strict";
// The whole top of the sale page as one drawing, 1280 by 440 at two screen pixels each. The page background, the banner
// and this game each show their own part of it, so no edge can be seen between them.

const WIDE = { W: 1280, H: 440, bank: 326 }, GAME = { x: 400, y: 140, W: 480, H: 300, S: 2 };
const EDGE = 28; // this many pixels at the sides of the game stay still and match the page background
const nearEdge = (x, r) => Math.abs(x - GAME.x) < r || Math.abs(x - GAME.x - GAME.W) < r;

const PLAN = {
  moon: { x: 752, y: 62, r: 21 },
  // flat colour down to row 140: there the banner ends, the page shows through for 10 rows, and the text column has the same colour
  sky: (x, y, horizon) => Math.max(0, 1 - Math.hypot(x - 752, (y - 62) * 1.1) / 62) ** 1.6 * 3.6 + Math.max(0, (y - 142) / (horizon - 142)) ** 1.7 * 5.4,
  clear: s => s.y > 126 && s.y < 146 || nearEdge(s.x, 3),
  clouds(box) { // rain clouds, lit from the moon's side: x, y of the flat foot, width, height
    const bodies = [[60, 50, 190, 17], [214, 92, 130, 13], [322, 44, 150, 18], [404, 112, 170, 16], [575, 122, 84, 8], [676, 98, 120, 13], [838, 60, 170, 20], [930, 116, 170, 15], [1040, 40, 170, 17], [1196, 90, 200, 21],
      [120, 190, 170, 13], [344, 200, 190, 17], [540, 178, 110, 9], [690, 206, 150, 12], [890, 192, 180, 17], [1060, 206, 150, 13], [1220, 178, 150, 12]];
    bodies.forEach(([cx, foot, w, h], i) => {
      const dice = random(i + 40), lobes = Array.from({ length: Math.round(w / 15) }, (_, n, all = Math.round(w / 15)) => { const k = (n + .5) / all * 2 - 1, r = 9 + dice() * 11; return { x: k * (w / 2 - r), r, h: h * (1 - k * k * .75) * (.55 + dice() * .5) }; });
      for (let x = -w / 2 | 0; x < w / 2; x++) {
        const top = Math.max(0, ...lobes.map(l => l.h * Math.sqrt(Math.max(0, 1 - ((x - l.x) / l.r) ** 2)))), slope = Math.max(0, ...lobes.map(l => l.h * Math.sqrt(Math.max(0, 1 - ((x + 2 - l.x) / l.r) ** 2)))) - top;
        const X = Math.round(cx + x), thin = Math.min(1, (w / 2 - Math.abs(x)) / 26);
        for (let y = 0; y < top + 2; y++) {
          const Y = foot - y, dot = BAYER[(Y & 3) * 4 + (X & 3)], glow = clamp(1.25 - Math.hypot(X - 752, Y - 62) / 110, 0, 1);
          if (dot > thin * 1.4 || y < 3 && dot > .35 + y * .3) continue;
          const lit = clamp((y - top + 4) / 4, 0, 1) + slope * (X < 752 ? .16 : -.16) + glow * .9, tone = clamp(Math.floor(lit * 2 + dot * .9), 0, 4);
          box(X, Y, 1, 1, ["#0c2432", "#11303e", "#183f4d", "#285a66", "#4f8788"][tone]);
        }
      }
    });
  },
  village({ g, box, palm, banana, house, string, ground, lamps, windows }) {
    const c = "#0d2f31", hi = "#1c4d47";
    const bamboo = (x, n) => { // a clump of tall bamboo that leans out at the top
      for (let i = 0; i < n; i++) {
        const tall = 74 + i * 29 % 38, lean = (i - n / 2) * 7, x0 = x + i * 3;
        for (let y = 0; y < tall; y++) { const k = y / tall, px = x0 + lean * k * k; box(px, ground + 3 - y, 2, 1, y % 9 === 0 ? "#3b7152" : "#17423a"); if (y > tall * .35 && y % 5 === 0) for (const d of [-1, 1]) for (let j = 0; j < 9; j++) box(px + d * j, ground + 3 - y + j * j * .07 - 1, 1, 2, j < 3 ? hi : "#1f5a47"); }
      }
    };
    const stack = x => { // a haystack round its pole
      for (let y = 0; y < 30; y++) { const w = Math.round(Math.sqrt(y / 30) * 19); for (let i = -w; i <= w; i++) box(x + i, ground - 26 + y, 1, 1, i > w * .4 ? "#5f4a2b" : (i * 7 + y * 3) % 5 === 0 ? "#a5854a" : "#80683a"); }
      box(x, ground - 34, 2, 9, "#4a3128");
    };
    const jar = (x, s) => { for (let y = 0; y < 13 * s; y++) { const k = y / (13 * s), w = Math.round((k < .14 ? 3.4 : 3.4 + Math.sin(Math.PI * Math.min(1, (k - .1) * .95)) * 4) * s); for (let i = -w; i < w; i++) box(x + i, ground + 6 - 13 * s + y, 1, 1, i > w * .35 ? "#4a2620" : i < -w * .4 ? "#a35b3b" : "#7c3f2c"); } };
    const fence = (a, b) => { for (let x = a; x < b; x += 6) box(x, ground - 7, 2, 12, "#4a3a2a"); box(a, ground - 5, b - a, 1, "#6b5538"); box(a, ground, b - a, 1, "#6b5538"); };

    const banyan = x => { // an old tree with hanging roots
      const knots = random(5);
      for (let i = 0; i < 46; i++) { const a = i * 2.4, d = Math.sqrt(i / 46), cx = x + Math.cos(a) * d * 44, cy = ground - 62 + Math.sin(a) * d * 24, r = 9 + knots() * 6; for (let yy = -r | 0; yy < r; yy++) { const w = Math.sqrt(r * r - yy * yy); for (let xx = -w | 0; xx < w; xx++) if (knots() < .93) box(cx + xx, cy + yy * .75, 1, 1, yy < -r * .35 && (xx * 3 + yy) % 4 ? "#2a6a55" : yy < r * .2 ? "#18473f" : "#0f3334"); } }
      for (const [dx, w, lean] of [[-12, 3, -5], [-5, 7, -2], [3, 8, 2], [12, 3, 6]]) for (let y = 0; y < 52; y++) { const k = y / 52; box(x + dx + lean * (1 - k) ** 2 * -1 + (k > .85 ? (k - .85) * lean * 12 : 0), ground - 46 + y, w + (k > .85 ? 3 : 0), 1, y % 7 < 2 ? "#3b2a26" : "#2a1d1e"); }
      for (let i = 0; i < 9; i++) box(x - 34 + i * 8, ground - 48, 1, 14 + i * 13 % 25, "#3a4a38");
    };
    const pavilion = x => { // where the water puppets play: red columns, two curved roofs
      const mid = x + 38, tiles = (y, half, rise, flare) => { for (let r = 0; r <= rise; r++) { const k = r / rise, w = half * (.42 + .58 * k ** 1.6); for (let i = Math.round(-w); i < w; i++) { const lift = Math.round(Math.max(0, Math.abs(i) - w + flare) ** 1.5 * .28 * k); box(mid + i, y + r - lift, 1, 1, r % 4 === 3 ? "#472026" : (i + (r >> 2) * 2 & 3) === 0 ? "#5e2a28" : i > w * .15 ? "#94452f" : "#7a3528"); } } box(mid - half * .42 - 2, y - 2, half * .84 + 4, 2, "#d0905a"); };
      box(x + 2, ground - 7, 72, 9, "#3c4347"); box(x + 2, ground - 7, 72, 1, "#76807a"); box(x - 2, ground + 1, 80, 4, "#2b3236");
      box(x + 8, ground - 38, 60, 31, "#25161a");
      for (let i = 0; i < 46; i++) box(x + 15 + i, ground - 34, 1, 25 - (i % 5 === 0), i % 5 === 0 ? "#7d3f28" : i % 5 === 1 ? "#e9a04a" : "#c9742f");
      box(x + 15, ground - 34, 46, 4, "#8e2f33"); for (let i = 0; i < 8; i++) box(x + 15 + i * 6, ground - 30, 4, 2, "#d9583f");
      for (const c of [6, 22, 51, 67]) { box(x + c, ground - 38, 3, 31, "#a23a30"); box(x + c, ground - 38, 1, 31, "#d9654a"); }
      tiles(ground - 52, 47, 14, 12); box(x + 20, ground - 60, 36, 8, "#25161a"); for (let i = 0; i < 6; i++) box(x + 22 + i * 6, ground - 59, 3, 5, "#e9a04a"); tiles(ground - 73, 31, 13, 10);
      box(mid - 1, ground - 80, 2, 6, "#e0b45e"); box(mid - 2, ground - 77, 4, 2, "#e0b45e");
      windows.push({ x: mid, y: ground - 21, r: 42, p: 1 });
      return { l: x - 8, r: x + 84, y: ground - 38 };
    };
    for (const [x, tall, lean] of [[30, 70, 8], [142, 58, -7], [292, 58, -5], [396, 66, -7], [414, 48, 6], [545, 64, 6], [562, 47, -5], [700, 56, 7], [868, 50, -6], [886, 68, 7], [1016, 60, 7], [1032, 46, -5], [1140, 66, -8]]) palm(x, ground + 2, tall, lean, c, hi);
    bamboo(150, 6); bamboo(1246, 8); bamboo(-6, 5);
    for (const [x, s] of [[126, 1], [280, .9], [392, 1], [570, 1], [742, .85], [884, 1], [1024, 1], [1150, .9]]) banana(x, ground + 3, s);
    banyan(228);
    const homes = [house(46, 66, 24, .5), house(306, 72, 25, .46), house(428, 68, 24, .5), house(626, 78, 26, .52), house(764, 62, 23, .5), pavilion(908), house(1072, 66, 24, .5), house(1176, 58, 22, .5)];
    for (const x of [512, 730, 1006, 14]) banana(x, ground + 4, .9);
    fence(116, 196); fence(1130, 1164); fence(842, 900);
    stack(1026); jar(386, 1); jar(376, .8); jar(1003, 1); jar(284, .9); jar(716, .9); jar(1140, 1);
    string(-4, homes[0].y - 8, homes[0].l + 4, homes[0].y, 5, 1);
    for (let i = 1; i < homes.length; i++) { const a = homes[i - 1], b = homes[i], far = b.l - a.r; string(a.r - 4, a.y, b.l + 4, b.y, Math.min(15, 5 + far / 10), Math.max(1, Math.round(far / 24))); }
    lamps.splice(0, lamps.length, ...lamps.filter(l => !nearEdge(l.x, 30)));
  },
  reeds(blade, rnd) {
    for (const [x, n, spread, tall] of [[24, 8, 60, 60], [168, 7, 40, 56], [298, 9, 50, 62], [400, 15, 46, 68], [880, 15, 46, 68], [985, 8, 50, 58], [1110, 8, 50, 60], [1240, 10, 60, 62]])
      for (let i = 0; i < n; i++) blade(x + (rnd() - .5) * spread, 384, tall * (.62 + rnd() * .5), (rnd() - .5) * 30, 3);
  },
};

// The still picture: the same drawing code that runs in the game, at time 0 and without anybody in it.
let whole;
function wholeScene() {
  if (whole) return whole;
  const was = { W, H, bank, scene, world, w2, mirror, mg, place, drawBoat, shown: rings.splice(0) };
  ({ W, H, bank } = WIDE);
  scene = makeScene(W, H, bank, PLAN);
  scene.lotus = [58, 214, 356, 922, 1066, 1190].map((x, i) => ({ x, y: bank + 12 + i * 5 % 17, v: 0, p: i }));
  world = sheetOf(W + M * 2, H + M * 2); w2 = world.getContext("2d");
  mirror = sheetOf(W + M * 2, H); mg = mirror.getContext("2d");
  w2.setTransform(1, 0, 0, 1, M, M); w2.imageSmoothingEnabled = false;
  drawBoat = () => {}; // the one in the middle belongs to the game
  drawVillage(w2, 0);
  plainRiver(w2, 0);
  const picture = sheetOf(W, H);
  picture.getContext("2d").drawImage(world, -M, -M);
  whole = { scene, picture };
  ({ W, H, bank, scene, world, w2, mirror, mg, drawBoat } = was);
  rings.push(...was.shown);
  return whole;
}
const slice = (from, { x, y, W, H }) => { const c = sheetOf(W, H); c.getContext("2d").drawImage(from, -x, -y); return c; };

let slab; // what the game needs of it, once
function gameScene() {
  if (slab) return slab;
  const { scene: s, picture } = wholeScene(), { x, y, W, H } = GAME;
  const here = list => list.map(o => ({ ...o, x: o.x - x, y: o.y - y })).filter(o => o.x > -40 && o.x < W + 40 && o.y > -9);
  const sides = slice(picture, GAME), g = sides.getContext("2d");
  g.globalCompositeOperation = "destination-in";
  const fade = g.createImageData(W, H);
  for (let i = 0; i < W * H; i++) { const d = Math.min(i % W, W - 1 - i % W); fade.data[i * 4 + 3] = 255 * clamp(Math.ceil((EDGE - d) / (EDGE - 10) * 6) / 6, 0, 1); }
  const f = sheetOf(W, H); f.getContext("2d").putImageData(fade, 0, 0); g.drawImage(f, 0, 0);
  const bank = WIDE.bank - y;
  return slab = { W, H, bank, ground: s.ground - y, moon: { x: -99, y: 0, r: 0 }, back: slice(s.back, GAME), front: slice(s.front, GAME), cloud: sheetOf(1, 1), sides,
    stars: here(s.stars), windows: here(s.windows), lamps: here(s.lamps), smoke: here(s.smoke).filter(o => o.x > 30 && o.x < W - 50),
    lotus: [70, 196, 318, 430].map((x, i) => ({ x, y: bank + 10 + i * 7 % 15, v: 2 + i % 3, p: i * 1.7 })) };
}

// ---------- the game inside the sale page: 960 by 600, two pixels to one, whatever the screen's own scaling ----------
const inPage = matchMedia("(width: 960px) and (height: 600px)");
const framed = () => inPage.matches;
const plainResize = resize, plainBuild = village.build, plainRiver = drawRiver, plainFlash = addFlash, plainDraw = draw, plainThings = village.things, plainDummy = village.drawDummy, plainHint = hintNow;
resize = () => {
  document.documentElement.classList.toggle("framed", framed());
  if (!framed()) { if (stage.framed) mirror = null; stage.framed = false; plainResize(); return; }
  if (stage.framed) return;
  stage.framed = true;
  const oldW = W, oldBank = bank;
  dpr = 1; ({ W, H, S } = GAME); bank = WIDE.bank - GAME.y; metre = 36;
  place.build(oldW, oldBank); place.size = "";
  stage.width = W * S; stage.height = H * S;
  world = sheetOf(W + M * 2, H + M * 2); w2 = world.getContext("2d");
  mirror = sheetOf(W + M * 2, H); mg = mirror.getContext("2d");
};
village.build = function (oldW, oldBank) {
  if (!framed()) { plainBuild.call(this, oldW, oldBank); return; }
  const make = makeScene, made = gameScene();
  makeScene = () => made;
  plainBuild.call(this, oldW, oldBank);
  makeScene = make;
};
const steady = (g, y, h) => g.drawImage(scene.sides, 0, y, W, h, 0, y, W, h); // light and water fade into the still picture at the sides
drawRiver = (g, t) => {
  plainRiver(g, t);
  if (!framed()) return;
  steady(g, bank, H - bank);
  for (const f of effects) if (f.y > bank - 12) drawPixel(g, f); // a DEMO mark is never covered
};
// The ground stays still where it meets the page; only the people and dummies shake.
let jolt = 0;
draw = () => {
  jolt = 0;
  if (!framed()) { plainDraw(); return; }
  const was = shake;
  jolt = was; shake = 0;
  plainDraw();
  shake = was;
};
village.things = function (g) {
  if (!framed()) { plainThings.call(this, g); return; }
  steady(g, 0, bank);
  const wild = () => jolt > .3 ? Math.round((Math.random() * 2 - 1) * Math.min(M, jolt)) : 0;
  g.save(); g.translate(wild(), wild());
  plainThings.call(this, g);
  g.restore();
};
village.drawDummy = function (g, d) { // it fades at the border of the game instead of being cut
  if (!framed()) { plainDummy.call(this, g, d); return; }
  const was = d.fade;
  d.fade = Math.min(was, clamp((d.cy + 6) / 26, 0, 1), clamp((Math.min(d.x, W - d.x) + 4) / 20, 0, 1));
  if (d.fade > 0) plainDummy.call(this, g, d);
  d.fade = was;
};
// A flash lights the middle of the sky and is gone at the border.
let glare = 0, glareColor = "#fff", glareShape;
addFlash = (color, k) => {
  if (!framed()) { plainFlash(color, k); return; }
  if (calm.matches || real - lastFlash < FLASH_GAP) return;
  lastFlash = real; glare = k; glareColor = color;
};
function drawGlare(g) {
  if (!framed() || glare < .01) return;
  glareShape ??= sheetOf(W, H);
  const s = glareShape.getContext("2d");
  if (glareShape.color !== glareColor) {
    glareShape.color = glareColor;
    const im = s.createImageData(W, H), c = rgb(glareColor);
    for (let i = 0; i < W * H; i++) { const x = i % W, y = i / W | 0, k = clamp(Math.min(x, W - x, y + 10) / 90, 0, 1); im.data.set([...c, 255 * Math.floor(k * 8 + BAYER[(y & 3) * 4 + (x & 3)]) / 8], i * 4); }
    s.putImageData(im, 0, 0);
  }
  g.globalAlpha = glare; g.drawImage(glareShape, 0, 0); g.globalAlpha = 1;
}
removeEventListener("resize", plainResize);
addEventListener("resize", () => resize());
