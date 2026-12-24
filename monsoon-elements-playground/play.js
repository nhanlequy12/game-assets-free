"use strict";
// The page of Monsoon Elements alone: every effect moves the straw dummies in its own way.
// Loaded after game.js, whose functions it wraps.

const ground = () => bank - 7;
const away = (d, x) => Math.abs(d.x - x) > 3 ? Math.sign(d.x - x) : pick1([-1, 1]);
const flight = x => x < village.farmer.x ? -1 : 1;
const close = (d, x, y, r) => Math.hypot(d.x - x, d.cy - y) < r + 14;
const standing = d => d.state === "stand";

// say: the line above the bar. near: who is touched. push: [sideways, up, spin]. stay: it comes down on its foot again.
const RULES = {
  fire_bolt: { say: "Aim it. One hard hit, and the dummy flies off smoking.", near: (d, x, y) => close(d, x, y, 14), push: (d, x) => [flight(x) * between(170, 230), between(240, 290), flight(x) * 11], after: d => { d.burn = 1.4; } },
  water_bolt: { say: "Aim it. It runs through the row and tumbles all in its way.", near: (d, x, y) => close(d, x, y, 14), push: (d, x) => [flight(x) * between(110, 160), between(130, 175), flight(x) * 7] },
  thunder_orb: { say: "Slow. It pulls dummies up to itself, then bursts.", near: (d, x, y) => close(d, x, y, 52), push: (d, x) => [away(d, x) * between(110, 190), between(200, 300), away(d, x) * 13] },
  lightning_strike: { say: "Falls from the sky and shoots what it hits straight up.", low: true, near: (d, x) => Math.abs(d.x - x) < 24, push: () => [between(-26, 26), between(420, 460), pick1([-16, 16])] },
  water_splash: { say: "Lifts dummies high. They come down on their foot, so hit them in the air.", low: true, stay: true, near: (d, x, y) => Math.abs(d.x - x) < 34 && d.cy > y - 100, push: () => [0, between(330, 370), 0] },
  fire_hit: { say: "A blast where you tap. It throws everything around it outwards.", near: (d, x, y) => close(d, x, y, 46), push: (d, x) => [away(d, x) * between(150, 210), between(190, 250), away(d, x) * 9] },
  water_hit: { say: "Shoves dummies along the bank. They stay on their foot.", stay: true, near: (d, x, y) => close(d, x, y, 30), push: (d, x) => [away(d, x) * between(190, 230), 90, 0] },
  spark_hit: { say: "Jumps from dummy to dummy, up to 4 in a row.", stay: true, near: (d, x, y) => close(d, x, y, 14), push: () => [0, 150, 0] },
  rain_splash: { say: "Stays for 3 seconds and bounces everything above it.", low: true, stay: true, near: (d, x, y) => Math.abs(d.x - x) < 30 && d.cy > y - 110, push: () => [0, between(190, 220), 0] },
};
village.hint = "Pick an effect. Tap anywhere to fire. Hit a dummy in the air to juggle it.";

let praised = -9;
function knock(d, [vx, up, va], rule) {
  const high = d.cy < d.gy - d.kind.h / 2 - 12;
  combo.n++; combo.t = 2.6;
  const big = combo.n % 5 === 0;
  say(d.x, Math.max(16, d.cy - 24), String(Math.round(between(9, 20) * (big ? 1.6 : 1))), big ? "#f2c76a" : "#fbeed0", big ? 2 : 1);
  if (high && real - praised > .4) praised = real, say(d.x, Math.max(30, d.cy - 8), "Juggle!", "#8fe0d0");
  d.pale = .09; d.squash = 0;
  burst(d.x, d.cy, [...STRAW, d.kind.cloth[0], STRAW[0]], 6, 70);
  if (calm.matches) { Object.assign(d, { state: "hop", vx: 0, vy: -90, va: 0 }); return; }
  Object.assign(d, { vx, vy: -up, va });
  if (rule.stay && d.state !== "air") { d.state = "hop"; return; }
  Object.assign(d, { state: "air", bounced: false, t: 0, land: Math.random() < .35 ? bank + 7 + Math.random() * 8 : d.gy });
  if (d.hat && Math.random() < .75) {
    d.hat = false;
    if (village.hats.length < 8) village.hats.push({ s: d.kind.hatImg, x: d.x, y: d.cy + d.kind.hatY, vx: Math.sign(vx) * between(10, 60), vy: -between(200, 320), a: 0, va: between(-6, 6), gy: d.gy, t: 0, fade: 1 });
  }
  if (!d.replaced) { d.replaced = true; village.due.push(between(.6, 1.5)); }
}
const solid = d => d.state !== "sink" && d.state !== "down";

let cause, chain; // which rule the effect that lands now follows
village.hit = (x, y) => {
  const rule = RULES[cause], struck = village.dummies.filter(d => solid(d) && rule.near(d, x, y));
  for (const d of struck) { knock(d, rule.push(d, x), rule); rule.after?.(d); }
  if (cause === "lightning_strike") for (const d of village.dummies) if (standing(d) && Math.abs(d.x - x) < 58) { d.state = "hop"; d.vx = 0; d.vy = -110; d.va = 0; } // the ground shakes
  if (cause === "spark_hit" && struck.length && chain.left > 0) {
    struck.forEach(d => chain.seen.add(d));
    const next = village.dummies.filter(d => solid(d) && !chain.seen.has(d) && d.x > 4 && d.x < W - 4).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (next) { chain.left--; links.push({ t: .08, d: next, chain }); }
  }
  return struck.length;
};
const links = [];

// ---------- shooting ----------
// Never faster than this, whatever the fingers do: no spot may blink more than 3 times a second. A tap that comes too early waits its turn.
const REST = .4, STORM_REST = .9;
let readyAt = 0, queued = null;
const plainFire = fire, plainMove = moveEffect, plainChoose = choose, plainStep = village.step, plainEnter = village.enter, plainOver = village.over;
fire = (e, x, y) => {
  if (real < readyAt) { queued = [e, x, y]; return; }
  queued = null;
  readyAt = real + (/lightning/.test(e.id) ? STORM_REST : REST);
  if (RULES[e.id].low) y = y > bank ? y : ground();
  if (framed()) x = clamp(x, 32, W - 32); // whole effects only: a cut one would show where the page ends
  if (e.id === "thunder_orb") y = Math.min(y, bank - 62); // above their heads, so that it lifts them
  if (e.kind === "area") keep(effects, f => f.e !== e); // one shower at a time
  const before = effects.length;
  plainFire(e, x, y);
  const f = effects.at(-1);
  if (!f || effects.length === before && f.e !== e) return;
  if (e.id === "thunder_orb") { f.vx *= .5; f.vy *= .5; f.left *= 2; }
  if (e.id === "water_bolt") f.done = new Set();
  if (e.id === "spark_hit") f.chain = { left: 3, seen: new Set() };
  if (e.id === "lightning_strike") { f.floor = f.y; f.fall = FALL; f.y = -20; }
};
const FALL = .2;
moveEffect = (f, dt) => {
  if (f.fall > 0) { // the bolt comes down from the clouds before it bursts
    f.fall -= dt;
    f.y = f.fall > 0 ? f.floor - (f.floor + 20) * f.fall / FALL : f.floor;
    return true;
  }
  if (f.done) for (const d of village.dummies) if (solid(d) && !f.done.has(d) && RULES.water_bolt.near(d, f.x, f.y)) { f.done.add(d); knock(d, RULES.water_bolt.push(d, f.x), RULES.water_bolt); showCombo(); }
  if (f.e.id === "thunder_orb" && !calm.matches) for (const d of village.dummies) {
    const dx = f.x - d.x, dy = f.y - d.cy;
    if (!solid(d) || Math.hypot(dx, dy) > 62) continue;
    if (d.state !== "air") Object.assign(d, { state: "air", bounced: false, land: d.gy, va: 5 * Math.sign(dx || 1), vx: 0, vy: -60 });
    d.vx += (dx * 26 - d.vx * 5) * dt; d.vy += (dy * 26 - d.vy * 5 - GRAVITY) * dt;
  }
  cause = f.from ?? f.e.id; chain = f.chain;
  const alive = plainMove(f, dt);
  if (!alive && f.e.kind === "bolt") effects.at(-1).from = f.e.id; // the burst at the end follows the rule of the bolt
  return alive;
};
village.step = function (dt) {
  if (queued && real >= readyAt) fire(...queued);
  keep(links, l => {
    if ((l.t -= dt) > 0) return true;
    if (solid(l.d)) start(byId.get("monsoon/spark_hit"), Math.round(l.d.x), Math.round(l.d.cy), { chain: l.chain });
    return false;
  });
  for (const d of this.dummies) if (d.burn > 0 && solid(d)) {
    d.burn -= dt;
    if (Math.random() < dt * 40 && sparks.length < PARTICLES) sparks.push({ x: d.x + between(-5, 5), y: d.cy + between(-6, 6), vx: 0, vy: -12, g: -50, life: .6, c: pick1(["#ee5a1c", "#ffa62b", "#5b5560", "#474350", "#36323c"]), big: true });
  }
  glare *= Math.max(0, 1 - 11 * dt);
  plainStep.call(this, dt);
};
village.over = function (g, t) {
  plainOver.call(this, g, t);
  drawGlare(g);
  if (this.dummies.some(d => d.land > bank)) for (const f of effects) drawPixel(g, f); // a dummy on its way to the river must not cover a DEMO mark
};
village.enter = function () { links.length = 0; queued = null; readyAt = 0; plainEnter.call(this); };
fireAt = (e, i) => {
  const t = place.target(i);
  fire(e, t.x, RULES[e.id].low ? ground() : t.y);
};
choose = i => {
  plainChoose(i);
  $("what").lastChild.textContent = RULES[tab.items[i].id].say;
};
resize();
if (framed()) veil = 0; // the page around it is already there
choose(chosen);
hintNow();
