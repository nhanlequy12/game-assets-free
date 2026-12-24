"use strict";
// The river village at night, drawn by code at one pixel per pixel. Nothing here comes from a pack.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SKY = ["#06111b", "#081a28", "#0b2434", "#0f3143", "#154152", "#1f5460", "#34706f", "#5d9384"];
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

function random(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function sheetOf(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// Light with visible steps, so that it belongs to the pixel art.
const lights = new Map();
function lightOf(color) {
  if (lights.has(color)) return lights.get(color);
  const c = sheetOf(64, 64), g = c.getContext("2d"), im = g.createImageData(64, 64), [r, gr, b] = rgb(color);
  for (let i = 0; i < 4096; i++) {
    const x = i % 64, y = i >> 6, d = Math.hypot(x - 31.5, y - 31.5) / 32;
    const v = Math.max(0, 1 - d) ** 1.7;
    im.data.set([r, gr, b, Math.floor(v * 9 + BAYER[(y & 3) * 4 + (x & 3)]) / 9 * 150], i * 4);
  }
  g.putImageData(im, 0, 0);
  lights.set(color, c);
  return c;
}

// plan: where things stand in a scene that is laid out by hand (src/monsoon/wide.js). Without it they follow the width.
function makeScene(W, H, bank, plan) {
  const rnd = random(11), back = sheetOf(W, H), g = back.getContext("2d");
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const ground = bank - 22, horizon = ground - 6;
  const moon = plan ? plan.moon : { x: Math.round(W * (W > 300 ? .6 : .56)), y: Math.round(Math.max(34, horizon * (W > 300 ? .27 : .4))), r: 14 };

  // Sky, brighter towards the horizon and around the moon
  const sky = g.createImageData(W, H), ramp = SKY.map(rgb);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const halo = Math.exp(-Math.hypot(x - moon.x, (y - moon.y) * 1.15) / 34) * 3.4;
    const v = plan ? plan.sky(x, y, horizon) : Math.min(1, y / horizon) ** 1.9 * 5.4 + halo;
    const c = ramp[Math.min(ramp.length - 1, Math.floor(v + BAYER[(y & 3) * 4 + (x & 3)]))];
    sky.data.set([...c, 255], (y * W + x) * 4);
  }
  g.putImageData(sky, 0, 0);
  const stars = Array.from({ length: Math.round(W * horizon / 1500) }, () => ({ x: rnd() * W | 0, y: rnd() * horizon * .6 | 0, p: rnd() * 6, b: rnd() < .2 }))
    .filter(s => Math.hypot(s.x - moon.x, s.y - moon.y) > 34 && !plan?.clear(s));
  for (let y = -moon.r; y <= moon.r; y++) {
    const w = Math.round(Math.sqrt((moon.r + .4) ** 2 - y * y));
    box(moon.x - w, moon.y + y, w * 2, 1, "#f4e7c3");
    box(moon.x + w * .45, moon.y + y, w * .55, 1, "#fff8e2");
  }
  for (const [x, y, w, h] of [[-8, -5, 6, 3], [-7, -2, 4, 2], [-2, 3, 7, 4], [-4, 5, 5, 2], [4, -8, 3, 2], [-10, 3, 3, 2]]) box(moon.x + x * moon.r / 14, moon.y + y * moon.r / 14, w * moon.r / 14, h * moon.r / 14, "#dccb9f");
  plan?.clouds(box);

  // Limestone hills, one row behind the other, with mist at their feet
  const hills = (count, tall, base, body, edge, mist) => {
    const tops = Array.from({ length: count }, (_, i) => ({ x: (i + rnd() * .9) / count * W * 1.1 - W * .03, w: 16 + rnd() * 24, h: tall * (.45 + rnd() * .55) }));
    const wave = [rnd() * 9, rnd() * 9];
    for (let x = 0; x < W; x++) {
      let h = 7 + Math.sin(x * .05 + wave[0]) * 3;
      for (const t of tops) {
        const d = Math.abs(x - t.x) / t.w;
        if (d < 1) h = Math.max(h, t.h * (1 - d ** 2.6) + Math.sin(x * .7 + wave[1]) * 1.4 + Math.sin(x * .23) * 2);
      }
      const y = Math.round(base - h);
      box(x, y, 1, base - y, body);
      box(x, y, 1, 1 + (x * 7 % 3 === 0 ? 2 : 0), edge);
      if (x % 5 < 2 && h > 16) box(x, y + 6 + x * 13 % 11, 1, 4 + x % 4, edge);
    }
    for (let y = 0; y < mist; y++) for (let x = 0; x < W; x++)
      if (y / mist * .8 > BAYER[(base - mist + y & 3) * 4 + (x & 3)]) box(x, base - mist + y, 1, 1, "#24535c");
  };
  hills(plan ? 21 : W > 300 ? 8 : 4, Math.min(74, horizon * .5), horizon, "#174452", "#205561", 20);
  hills(plan ? 18 : W > 300 ? 7 : 4, Math.min(44, horizon * .34), horizon + 3, "#0f3340", "#17434f", 12);

  // Far bank under the village
  box(0, horizon, W, H - horizon, "#0c2029");
  for (let x = 0; x < W; x++) box(x, horizon - 2 - (x * 31 % 7 < 3) - (x * 17 % 11 < 2), 1, 5, "#0c2a30");

  const palm = (x, y, tall, lean, c, hi) => {
    let tx = x, ty = y;
    for (let i = 0; i < tall; i++) { tx = x + lean * (i / tall) ** 2; ty = y - i; box(tx, ty, 2, 1, i % 5 ? c : hi); }
    for (const [dir, len, up] of [[-1, 20, .9], [1, 20, .9], [-1, 23, .35], [1, 23, .35], [-1, 15, 1.7], [1, 15, 1.7], [-1, 17, -.1], [1, 17, -.1]])
      for (let i = 0; i < len; i++) {
        const k = i / len, px = tx + dir * i * (1 - k * .25), py = ty - up * i + k * k * len * 1.05, hang = Math.round((1 - Math.abs(k - .45)) * 6);
        box(px, py, 1, hang, c);
        box(px, py, 1, 1, hi);
      }
  };
  const banana = (x, y, s) => {
    for (const [dx, up, len] of [[-1, 1.5, 17], [1, 1.6, 18], [-1, .7, 16], [1, .75, 17], [.15, 2, 20]])
      for (let i = 0; i < len * s; i++) {
        const k = i / (len * s), px = x + dx * i * .8, py = y - 6 - up * i * .72 + k * k * 13 * s, fat = Math.sin(Math.PI * Math.min(1, k * 1.05 + .08)) * 5 * s;
        box(px, py - fat / 2, 1, fat, i % 4 === 3 ? "#123c36" : "#1b5446");
        box(px, py - fat / 2, 1, 1, "#2f7a5c");
      }
    box(x - 1, y - 9, 3, 9, "#23483a");
  };

  // Stilt houses with clay tiles
  const windows = [], lamps = [], smoke = [];
  const house = (x, w, tall, door) => {
    const floor = ground - 9, wall = floor - tall, rise = Math.round(w * .3), mid = x + w / 2;
    for (let i = 0; i < 5; i++) box(x + 2 + i * (w - 6) / 4, floor, 2, 12, "#150f12");
    box(x + 1, wall, w - 2, tall, "#2c1b1c");
    for (let i = 4; i < w - 2; i += 5) box(x + i, wall, 1, tall, "#3a2422");
    const light = (lx, ly, lw, lh) => {
      box(lx - 1, ly - 1, lw + 2, lh + 2, "#5b3526");
      box(lx, ly, lw, lh, "#f3a545");
      box(lx, ly + lh * .35, lw, lh * .65, "#ffcb72");
      for (let i = 3; i < lw; i += 4) box(lx + i, ly, 1, lh, "#a55a2c");
      box(lx, ly + lh / 2, lw, 1, "#a55a2c");
      windows.push({ x: lx + lw / 2, y: ly + lh / 2, r: lw + 14, p: rnd() * 6 });
    };
    const dw = 8, dx = x + w * door - dw / 2;
    light(x + w * .13, wall + 6, 11, 9);
    if (w > 50) light(x + w * .87 - 11, wall + 6, 11, 9);
    box(dx - 1, wall + 3, dw + 2, tall - 3, "#5b3526");
    box(dx, wall + 4, dw, tall - 4, "#d97e34");
    box(dx, wall + 4, dw / 2, tall - 4, "#8a3f22");
    box(x - 4, floor - 1, w + 8, 3, "#4e3126");
    box(x - 4, floor - 1, w + 8, 1, "#7d5138");
    for (let i = 0; i <= w + 6; i += 6) if (Math.abs(x - 3 + i - dx - dw / 2) > 7) box(x - 3 + i, floor - 6, 1, 5, "#5d3b2b");
    for (const [a, b] of [[x - 3, dx - 4], [dx + dw + 4, x + w + 4]]) box(a, floor - 7, b - a, 1, "#6f4631");
    // The eaves are wider than the wall and turn up at the ends.
    for (let r = 0; r <= rise; r++) {
      const k = r / rise, half = w * .24 + (w * .32 + 5) * k ** 1.25, y = wall - rise + r + 3;
      for (let c = Math.round(mid - half); c < mid + half; c++) {
        const lift = Math.round(Math.max(0, Math.abs(c - mid) - half + 7) * .45 * k), tile = ((c + (r >> 2) * 2) % 4 + 4) % 4;
        box(c, y - lift, 1, 1, r % 4 === 3 ? "#4b211d" : tile === 0 ? "#602b22" : c > mid - half * .1 ? "#98492f" : "#7f3a29");
      }
    }
    box(mid - w * .24 - 2, wall - rise + 1, w * .48 + 4, 2, "#c4764d");
    box(mid - w * .24 - 3, wall - rise - 1, 3, 3, "#c4764d");
    box(mid + w * .24, wall - rise - 1, 3, 3, "#c4764d");
    smoke.push({ x: mid + w * .12, y: wall - rise });
    return { l: x - 6, r: x + w + 6, y: wall + 1 };
  };
  const wide = W > 300;
  // Silk lanterns on lines from roof to roof
  const string = (x0, y0, x1, y1, sag, n) => {
    for (let x = Math.round(x0); x < x1; x++) {
      const k = (x - x0) / (x1 - x0);
      box(x, y0 + (y1 - y0) * k + Math.sin(Math.PI * k) * sag, 1, 1, "#1b2226");
    }
    for (let i = 1; i <= n; i++) {
      const k = i / (n + 1);
      lamps.push({ x: Math.round(x0 + (x1 - x0) * k), y: Math.round(y0 + (y1 - y0) * k + Math.sin(Math.PI * k) * sag), c: lamps.length % 4, p: rnd() * 6 });
    }
  };
  if (plan) plan.village({ g, box, palm, banana, house, string, ground, lamps, windows });
  else {
    palm(W * (wide ? .30 : .47), ground + 2, wide ? 62 : 70, 6, "#0d2f31", "#1c4d47");
    palm(W * (wide ? .335 : .55), ground + 2, 46, -5, "#0d2f31", "#1c4d47");
    palm(W * .965, ground + 2, 66, -8, "#0d2f31", "#1c4d47");
    banana(W * (wide ? .36 : .52), ground + 3, 1);
    const homes = wide ? [house(W * .06, 68, 24, .5), house(W * .47, 78, 26, .52), house(W * .76, 62, 23, .5)] : [house(6, 64, 24, .52), house(W - 74, 66, 24, .5)];
    banana(W * (wide ? .235 : .02), ground + 4, .9);
    banana(W * (wide ? .72 : .99), ground + 4, .85);
    if (wide) banana(W * .93, ground + 4, 1);
    if (wide) {
      string(-4, homes[0].y - 10, homes[0].l + 4, homes[0].y, 5, 1);
      string(homes[0].r - 4, homes[0].y, homes[1].l + 4, homes[1].y, 15, 5);
      string(homes[1].r - 4, homes[1].y, homes[2].l + 4, homes[2].y, 9, 2);
    } else {
      string(homes[0].r - 4, homes[0].y, homes[1].l + 4, homes[1].y, 12, 3);
      string(-4, homes[0].y - 66, W + 4, homes[0].y - 88, 26, 6);
    }
  }

  // Near bank: a trodden path, grass, stones and wooden piles against the river
  const path = bank - 18;
  for (let y = path; y < bank; y++) for (let x = 0; x < W; x++) {
    const k = (y - path) / 18, n = Math.sin(x * .31 + y * 1.7) + Math.sin(x * .11 - y * .9);
    box(x, y, 1, 1, k < .16 ? (n > .4 ? "#1d4a3a" : "#163a31") : k > .82 ? (n > .5 ? "#33221e" : "#251917") : n > 1.25 ? "#5a4030" : n < -1.3 ? "#36261f" : "#47322a");
  }
  for (let x = 0; x < W; x += 1 + rnd() * 3 | 0) box(x, path - 1 - rnd() * 3, 1, 4, rnd() < .4 ? "#2e6a4a" : "#1c4a39");
  for (let i = 0; i < W / 16; i++) { const x = rnd() * W, y = path + 5 + rnd() * 8; box(x, y, 3 + rnd() * 3, 2, "#6d5442"); box(x, y + 2, 4, 1, "#2c1f1a"); }
  for (let x = 3; x < W; x += 9 + rnd() * 5) { box(x, bank - 5, 3, 8, "#3f2a22"); box(x, bank - 5, 1, 8, "#6b4a37"); box(x, bank - 5, 3, 1, "#8a6146"); }

  // Near plants in front of everything, almost black
  const front = sheetOf(W, H), f = front.getContext("2d");
  const blade = (x, y, h, lean, w) => {
    for (let i = 0; i < h; i++) {
      const k = i / h;
      f.fillStyle = k > .75 ? "#0a2229" : "#061219";
      f.fillRect(Math.round(x + lean * k * k), Math.round(y - i + Math.max(0, k - .7) * 14), Math.max(1, Math.round(w * (1 - k))), 1);
    }
  };
  if (plan) plan.reeds(blade, rnd);
  else for (let i = 0; i < 17; i++) {
    blade(rnd() * W * .09 - 3, H, H - bank + 4 + rnd() * 22, (rnd() - .35) * 26, 3);
    blade(W - rnd() * W * .08, H, H - bank + 4 + rnd() * 26, (rnd() - .65) * 26, 3);
  }

  const cloud = sheetOf(W * 2, 60), cg = cloud.getContext("2d");
  for (let i = 0; i < (plan ? 0 : 9); i++) {
    const cx = rnd() * W * 2, cy = 8 + rnd() * 44, len = 40 + rnd() * 70;
    for (let y = -4; y <= 4; y++) for (let x = -len; x < len; x++) {
      const v = 1 - Math.abs(x / len) ** 1.5 - Math.abs(y / 4.5) + Math.sin(x * .13 + i) * .16;
      if (v > .1 + BAYER[(Math.round(cy) + y & 3) * 4 + (Math.round(cx) + x & 3)] * .7) { cg.fillStyle = y < -1 ? "#2b5b66" : "#1a4250"; for (const o of [-W * 2, 0, W * 2]) cg.fillRect(Math.round(cx + x + o), Math.round(cy + y), 1, 1); }
    }
  }
  return { W, H, bank, ground, moon, back, front, cloud, stars, windows, lamps, smoke,
    lotus: Array.from({ length: wide ? 4 : 3 }, (_, i) => ({ x: W * (.12 + i * .29), y: bank + 9 + i * 7 % 15, v: 2 + rnd() * 2, p: rnd() * 6 })) };
}

const SILK = [["#e2552f", "#ffb35c", "#8e2a1c"], ["#f0b23c", "#fff0a8", "#a4651c"], ["#e0708a", "#ffd0c4", "#8b3450"], ["#3fa287", "#c9f5c4", "#1d5a50"]];

function drawLamp(g, l, t) {
  const sway = Math.round(Math.sin(t * 1.1 + l.p) * 1.2), x = l.x + sway, y = l.y + 2, [body, core, dark] = SILK[l.c];
  g.fillStyle = "#1b2226"; g.fillRect(l.x, l.y, 1, 2);
  g.fillStyle = dark; g.fillRect(x - 2, y, 5, 1); g.fillRect(x - 2, y + 9, 5, 1);
  g.fillStyle = body; g.fillRect(x - 3, y + 1, 7, 8); g.fillRect(x - 4, y + 3, 9, 4);
  g.fillStyle = core; g.fillRect(x - 1, y + 2, 3, 6);
  g.fillStyle = body; g.fillRect(x, y + 10, 1, 3 + (l.c & 1));
}

function drawLotus(g, l, t) {
  const x = Math.round(l.x), y = Math.round(l.y + Math.sin(t * 1.3 + l.p));
  g.fillStyle = "#0d3a42"; g.fillRect(x - 7, y + 2, 15, 1);
  g.fillStyle = "#a93f63"; g.fillRect(x - 5, y, 11, 2); g.fillRect(x - 6, y - 1, 2, 2); g.fillRect(x + 5, y - 1, 2, 2);
  g.fillStyle = "#f28fa0"; g.fillRect(x - 3, y - 2, 2, 3); g.fillRect(x + 2, y - 2, 2, 3); g.fillRect(x - 4, y, 9, 1);
  g.fillStyle = "#ffe39a"; g.fillRect(x, y - 3 - (t * 5 + l.p & 1), 1, 4);
}

function drawBoat(g, x, y) {
  x = Math.round(x); y = Math.round(y);
  const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  r(-24, -2, 6, 2, "#5e3d2c"); r(18, -2, 6, 2, "#5e3d2c"); r(-21, 0, 42, 2, "#7a5139"); r(-19, 2, 38, 2, "#412a22"); r(-15, 4, 30, 1, "#241815");
  for (let i = 0; i < 20; i++) { const h = Math.round(Math.sqrt(100 - (i - 9.5) ** 2) * .9); r(i - 10, -h - 1, 1, h + 1, i % 4 ? "#6d5a37" : "#8d7848"); r(i - 10, -h - 1, 1, 1, "#b39a5f"); }
  r(-4, -6, 8, 6, "#1e1512"); r(13, -11, 1, 11, "#4a3128"); r(14, -11, 4, 1, "#4a3128"); r(16, -10, 3, 4, "#ffd27a"); r(16, -10, 1, 4, "#e88a35");
}
