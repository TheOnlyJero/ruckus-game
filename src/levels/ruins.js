// MOONLIT RUINS: a stage that is built from a seed.
//
// Two halves, so the generator can be tested (and later scrolled) without any graphics:
//   1. generateRuins(W, H, gy, { seed, ... })  ->  a plain LAYOUT object (data only, no Phaser). Same seed + size = same map.
//   2. buildRuins(scene, W, H, gy, { seed })   ->  turns a layout into parallax layers, one-way platform colliders and the flag.
//      paintRuinsPreview(ctx, scene, ...)      ->  the same picture flat on a 2D canvas (the lobby's map card).
//
// LAYOUT (everything is in world pixels, y grows downward, gy = the top of the ground you stand on):
//   ground:    [{ id, x0, x1, y, ground:true }]   walkable ground segments (one long one; `pits` option splits it)
//   platforms: [{ id, kind:'s'|'m'|'i', x0, x1, y, w, h, tier, support }]   y = the walkable top. tier 1 is reached from the ground,
//                                                                         tier 2 from tier 1 ... `support` = the surface it was placed to be reached from
//   pillars:   [{ kind:'s'|'l', layer:0|1, x, bottom, flip }]    background columns (layer 0 far and hazy, 1 nearer)
//   moon:      { x, y }       flag: { x, y, onId }   (x = the pole, y = the platform top it stands on)
//
// Every platform is reachable: each one is placed relative to a surface that can already be reached, using the jump numbers of the
// weakest character (src/config.js PLAYER), and the finished layout is checked again by a flood fill (verify) before it is used.
import { PLAYER } from '../config.js';

export const RUINS = { floorH: 56, hudTop: 100 };                 // floorH: how much of the ground tile shows; hudTop: no platform surface above this (the HUD lives there)
const FILES = { rn_sky: 'sky', rn_moon: 'moon', rn_pil_s: 'pillar_s', rn_pil_l: 'pillar_l', rn_plat_s: 'plat_s', rn_plat_m: 'plat_m', rn_plat_i: 'plat_i', rn_ground: 'ground' };
export function preloadRuins(scene) { for (const [k, f] of Object.entries(FILES)) if (!scene.textures.exists(k)) scene.load.image(k, `assets/world/ruins/${f}.png`); }

export const KINDS = { s: { w: 54, h: 17, key: 'rn_plat_s' }, m: { w: 114, h: 35, key: 'rn_plat_m' }, i: { w: 91, h: 36, key: 'rn_plat_i' } };
const PILLAR = { s: { w: 19, h: 70 }, l: { w: 34, h: 123 } };
const SKY_H = 189, SKY_BELOW = 20;                                 // the sky picture ends this far below the ground line (the ground hides it)
const HAZE = [120, 68, 116];                                       // atmospheric haze colour the pillars fade into
const MIST_RGB = 0x84507a;

// ---------------------------------------------------------------------------------------------------------------- jump reach
// Numbers for the WEAKEST player (jump stat 0.9, heavy character speed 0.86), standing jump, a little short of full speed.
const G = PLAYER.gravity, V = PLAYER.jumpSpeed * 0.9, SPEED = PLAYER.runSpeed * 0.86 * 0.8;
export const MAX_RISE = Math.floor((V * V) / (2 * G) * 0.92);      // how far up one jump is trusted to go (about 50 px)
/** the widest empty gap (edge to edge) one jump can cross when it ends `rise` px higher (negative = lower) */
export function gapMax(rise) {
  const d = V * V - 2 * G * rise; if (d < 0) return 0;
  return Math.min(60, SPEED * ((V + Math.sqrt(d)) / G) * 0.8);
}

// ---------------------------------------------------------------------------------------------------------------- generator
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hGap = (a, b) => Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1));        // empty space between two surfaces, side to side (0 = they overlap)

/**
 * Options: seed; density (1 = normal, how many platforms); tiers (max floors, default 3, fewer if the screen is short);
 * pits (number of gaps in the ground, default 0: on an open stage a pit is a lost stock, and the Horde's ground enemies walk on one flat line).
 */
export function generateRuins(W, H, gy, opt = {}) {
  const seed0 = (opt.seed ?? 1) >>> 0;
  for (let attempt = 0; attempt < 24; attempt++) {
    const L = attemptLayout(W, H, gy, { ...opt, seed: (seed0 + attempt * 7919) >>> 0 });
    if (verify(L)) { L.seed = seed0; L.attempt = attempt; return L; }
  }
  const L = attemptLayout(W, H, gy, { ...opt, seed: seed0, density: 0, pits: 0 });      // cannot happen in practice; a bare floor is always playable
  L.seed = seed0; L.attempt = -1; return L;
}

function attemptLayout(W, H, gy, opt) {
  const rnd = rng(opt.seed), R = (a, b) => a + (b - a) * rnd(), pick = (a) => a[Math.floor(rnd() * a.length)];
  const wide = W / 480, dens = opt.density ?? 1, yMin = RUINS.hudTop, margin = 14;
  const tiers = dens <= 0 ? 0 : Math.max(1, Math.min(opt.tiers ?? 3, Math.floor((gy - yMin) / 38)));

  // --- ground: one long segment, or several with jumpable pits (never in the middle, where players start) ---
  const ground = []; let pid = 0, cut = -300;
  const pits = []; for (let i = 0; i < (opt.pits ?? 0); i++) { const w = Math.round(R(42, Math.min(56, gapMax(0) - 4))), x = R(W * 0.12, W * 0.88 - w); if (Math.abs(x + w / 2 - W / 2) > 90 && pits.every((p) => Math.abs(p.x - x) > 110)) pits.push({ x: Math.round(x), w }); }
  pits.sort((a, b) => a.x - b.x);
  for (const p of pits) { ground.push({ id: pid++, x0: cut, x1: p.x, y: gy, ground: true }); cut = p.x + p.w; }
  ground.push({ id: pid++, x0: cut, x1: W + 300, y: gy, ground: true });

  // --- platforms: floor by floor, each one placed so that it can be reached from a surface that is already there ---
  const plats = []; let id = 100;
  const blocked = (x0, x1, y) => plats.some((q) => Math.min(x1, q.x1) - Math.max(x0, q.x0) + 20 > 0 && Math.abs(y - q.y) < 56);      // 10 px of air on each side, and head room for a stickman (one above another needs 56 px)
  const place = (tier, forced) => {
    for (let tries = 0; tries < 60; tries++) {
      const kind = forced || (tier === 1 ? pick(['m', 'm', 'i', 's', 'i']) : pick(['s', 's', 'i', 'i', 'm']));
      const w = KINDS[kind].w, sup = tier === 1 ? pick(ground) : pick(plats.filter((p) => p.tier === tier - 1));
      if (!sup) return false;
      const rise = Math.round(R(30, MAX_RISE - 3)), y = Math.round(sup.y - rise); if (y < yMin) continue;
      let x;
      if (sup.ground) { const lo = Math.max(margin, sup.x0), hi = Math.min(W - margin, sup.x1) - w; if (hi <= lo) continue; x = Math.round(R(lo, hi)); }
      else { const g = R(8, Math.max(9, gapMax(rise) * 0.85)); x = Math.round(rnd() < 0.5 ? sup.x1 + g : sup.x0 - g - w); }
      if (x < margin || x + w > W - margin || blocked(x, x + w, y)) continue;
      plats.push({ id: id++, kind, x0: x, x1: x + w, y, w, h: KINDS[kind].h, tier, support: sup.id }); return true;
    }
    return false;
  };
  for (let tier = 1; tier <= tiers; tier++) {
    const want = Math.max(1, Math.round(R(2.2, 3.2) * wide * dens * (tier === 1 ? 1.15 : tier === 2 ? 0.9 : 0.6)));
    if (tier === Math.min(2, tiers)) place(tier, 'i');      // an island on the second floor first (the flag's home), the rest after it
    for (let k = 0; k < want; k++) place(tier, null);
  }
  if (tiers > 0 && !plats.some((p) => p.kind === 'i')) place(Math.min(2, tiers), 'i') || place(1, 'i');      // there is always one island: the flag's home

  // --- the flag stands on the highest island (its fallback: the widest platform) ---
  const isl = plats.filter((p) => p.kind === 'i').sort((a, b) => a.y - b.y)[0] || plats.slice().sort((a, b) => b.w - a.w)[0];
  const flag = isl ? { x: Math.round((isl.x0 + isl.x1) / 2), y: isl.y, onId: isl.id } : { x: Math.round(W / 2), y: gy, onId: ground[0].id };

  // --- moon in the upper left or right, away from the HUD in the middle ---
  const moon = { x: Math.round(rnd() < 0.5 ? R(100, W / 2 - 120) : R(W / 2 + 120, W - 100)), y: Math.round(R(40, 62)) };      // (clear of the player HUDs in the corners and the wave HUD in the middle)

  // --- pillars: two layers of broken columns standing in the mist, some sunk deeper than others so the tops vary ---
  const pillars = [];
  for (const layer of [0, 1]) {
    let x = -240 + R(0, 40);
    while (x < W + 240) {
      const kind = layer === 0 ? (rnd() < 0.55 ? 's' : 'l') : (rnd() < 0.6 ? 'l' : 's'), p = PILLAR[kind];
      pillars.push({ kind, layer, x: Math.round(x), bottom: Math.round(gy + 4 + (kind === 'l' ? R(0, 38) : R(0, 14))), flip: rnd() < 0.5 });
      x += p.w + (layer === 0 ? R(30, 95) : R(55, 150));
    }
  }
  return { W, H, gy, seed: opt.seed, ground, platforms: plats, pillars, moon, flag, pits };
}

/** flood fill: can every platform be reached from the ground, using only the jump numbers above? */
export function verify(L) {
  const all = L.ground.concat(L.platforms), seen = new Set([L.ground[0].id]), todo = [L.ground[0]];
  while (todo.length) {
    const a = todo.pop();
    for (const b of all) {
      if (seen.has(b.id)) continue;
      const rise = a.y - b.y, gap = hGap(a, b);               // rise > 0: b is higher than a
      if (rise > MAX_RISE || (rise > 0 ? gap > gapMax(rise) : gap > 56)) continue;      // (stepping down is just walking off the edge)
      seen.add(b.id); todo.push(b);
    }
  }
  return seen.size === all.length && L.platforms.every((p) => p.x0 >= 0 && p.x1 <= L.W);
}

// ---------------------------------------------------------------------------------------------------------------- pictures
/** the pillars fade into the haze: far ones more, and every pillar melts into the mist at its foot (flat bands, no smooth gradient) */
function ensureHazed(scene) {
  const make = (src, dst, k0, k1) => {
    if (scene.textures.exists(dst)) return;
    const im = scene.textures.get(src).getSourceImage(), w = im.width, h = im.height, t = scene.textures.createCanvas(dst, w, h), c = t.getContext();
    c.drawImage(im, 0, 0); const d = c.getImageData(0, 0, w, h), p = d.data;
    for (let y = 0; y < h; y++) {
      const k = Math.round((k0 + (k1 - k0) * Math.pow(y / (h - 1), 2)) * 10) / 10;
      for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!p[i + 3]) continue; for (let n = 0; n < 3; n++) p[i + n] = Math.round(p[i + n] + (HAZE[n] - p[i + n]) * k); }
    }
    c.putImageData(d, 0, 0); t.refresh();
  };
  make('rn_pil_s', 'rn_pil_s0', 0.6, 0.95); make('rn_pil_l', 'rn_pil_l0', 0.6, 0.95);        // far layer
  make('rn_pil_s', 'rn_pil_s1', 0.35, 0.9); make('rn_pil_l', 'rn_pil_l1', 0.35, 0.9);        // nearer layer
}
const MIST = [[0.1, 0], [0.18, 1], [0.3, 2], [0.44, 3], [0.6, 4]];                          // [alpha, band index from the top], 12 px each
const MIST_H = 12, MIST_TOP = 58;                                                           // mist starts this far above the ground line

/** the flag: a pole with a round base and a purple cloth that waves. Drawn pixel by pixel into a 2D context at (ox, oy) = the top left of a 30x48 cell; frame = 0..5 */
export const FLAG = { w: 30, h: 48, frames: 6, poleX: 3 };
export function drawFlag(c, ox, oy, frame) {
  const INK = '#1c1131', WOOD = '#7a4e34', WOOD_L = '#a56d46', CL = '#6038be', CL_L = '#8c64eb', CL_D = '#42268c', GOLD = '#ffd35a';
  const px = (x, y, col) => { c.fillStyle = col; c.fillRect(ox + x, oy + y, 1, 1); };
  for (let y = 4; y < 44; y++) { px(1, y, INK); px(2, y, WOOD); px(3, y, y % 5 < 2 ? WOOD_L : WOOD); px(4, y, INK); }       // pole
  for (let y = 41; y < 48; y++) for (let x = 0; x < 8; x++) { const dx = x - 3.5, dy = y - 44.5; if (dx * dx / 16 + dy * dy / 9 <= 1) px(x, y, INK); }           // round base
  for (let y = 42; y < 47; y++) for (let x = 1; x < 7; x++) { const dx = x - 3.5, dy = y - 44.5; if (dx * dx / 9 + dy * dy / 4 <= 1) px(x, y, y < 44 ? WOOD_L : WOOD); }
  px(2, 2, INK); px(3, 2, INK); px(2, 3, GOLD); px(3, 3, GOLD); px(2, 1, INK); px(3, 1, INK);                                                   // finial
  const ph = frame / FLAG.frames * Math.PI * 2, cols = [];
  for (let i = 0; i < 22; i++) {                                                                                                                  // the cloth: column by column, the free end waves more
    const wave = Math.round(Math.sin(ph - i * 0.5) * 1.7 * Math.min(1, i / 8)), hh = i < 17 ? 12 : Math.max(2, 12 - (i - 16) * 2.2);
    cols.push({ top: 6 + wave + (i < 17 ? 0 : Math.round((12 - hh) / 2)), h: Math.round(hh) });
  }
  cols.forEach((q, i) => { for (let y = q.top - 1; y <= q.top + q.h; y++) px(5 + i, y, INK); });                                                  // outline first,
  cols.forEach((q, i) => { for (let y = 0; y < q.h; y++) px(5 + i, q.top + y, y < 2 ? CL_L : y >= q.h - 2 ? CL_D : CL); });                       // then the cloth
  px(4, 5, INK); px(4, 18, INK);
}

/** where a platform's picture goes: its walkable top sits on layout y */
const platPos = (p) => ({ x: p.x0, y: p.y - 1 });

/** the whole stage on a flat 2D canvas (the lobby's preview). Needs the ruins textures to be loaded in this scene */
export function paintRuinsPreview(c, scene, L) {
  ensureHazed(scene);
  const img = (k) => scene.textures.get(k).getSourceImage(), W = L.W, H = L.H, gy = L.gy, skyTop = gy + SKY_BELOW - SKY_H;
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#1c1131'; c.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 672) c.drawImage(img('rn_sky'), x, skyTop);
  c.drawImage(img('rn_moon'), L.moon.x - 30, L.moon.y - 30);
  const mist = (a) => { for (const [al, i] of MIST) { c.fillStyle = `rgba(132,80,122,${al * a})`; c.fillRect(0, gy - MIST_TOP + i * MIST_H, W, MIST_H); } };
  for (const layer of [0, 1]) {
    for (const p of L.pillars) if (p.layer === layer) { const im = img(`rn_pil_${p.kind}${layer}`); c.save(); c.translate(p.x + (p.flip ? im.width : 0), p.bottom - im.height); if (p.flip) c.scale(-1, 1); c.drawImage(im, 0, 0); c.restore(); }
    mist(layer === 0 ? 1 : 0.55);
  }
  const g = img('rn_ground'); for (const s of L.ground) for (let x = Math.max(0, s.x0); x < Math.min(W, s.x1); x += g.width) { c.save(); c.beginPath(); c.rect(Math.max(0, s.x0), gy, Math.min(W, s.x1) - Math.max(0, s.x0), H - gy); c.clip(); c.drawImage(g, x, gy); c.restore(); }
  for (const p of L.platforms) { const q = platPos(p); c.drawImage(img(KINDS[p.kind].key), q.x, q.y); }
  drawFlag(c, L.flag.x - FLAG.poleX, L.flag.y - FLAG.h, 1);
}

// ---------------------------------------------------------------------------------------------------------------- the stage in the game
/**
 * Builds the stage into a Phaser scene: parallax layers, ground, platforms (one-way: you land on top, you pass through from below and the sides),
 * the flag. Returns { layout, regen(seed), destroy() }. regen throws the old stage away and builds a new one (handy for testing: scene.ruins.regen()).
 */
export function buildRuins(scene, W, H, gy, opt = {}) {
  ensureHazed(scene);
  const E = 900, objs = [], solids = [], out = { layout: null };
  const add = (o) => { objs.push(o); return o; };
  const solid = (x, y, w, h, oneWay) => { const r = scene.addSolid(x, y, w, h); if (oneWay) { const k = r.body.checkCollision; k.down = false; k.left = false; k.right = false; } solids.push(r); return r; };

  function make(seed) {
    const L = out.layout = generateRuins(W, H, gy, { ...opt, seed }), skyTop = gy + SKY_BELOW - SKY_H;
    // sky: the picture (already mirrored so it tiles) and a flat colour above it that carries on past the top
    add(scene.add.rectangle(-E, skyTop - 900, W + 2 * E, 900, 0x1c1131).setOrigin(0, 0).setDepth(-23));
    add(scene.add.tileSprite(-E, skyTop, W + 2 * E, SKY_H, 'rn_sky').setOrigin(0, 0).setDepth(-22));
    add(scene.add.image(L.moon.x, L.moon.y, 'rn_moon').setDepth(-21).setScrollFactor(0.93));
    const mist = (depth, a) => { for (const [al, i] of MIST) add(scene.add.rectangle(-E, gy - MIST_TOP + i * MIST_H, W + 2 * E, MIST_H, MIST_RGB, al * a).setOrigin(0, 0).setDepth(depth)); };
    for (const layer of [0, 1]) {
      for (const p of L.pillars) if (p.layer === layer) { const im = add(scene.add.image(p.x, p.bottom, `rn_pil_${p.kind}${layer}`).setOrigin(0, 1).setFlipX(p.flip).setDepth(layer === 0 ? -20 : -18).setScrollFactor(layer === 0 ? 0.9 : 0.96)); void im; }
      mist(layer === 0 ? -19 : -17, layer === 0 ? 1 : 0.55);
    }
    // ground: the tile along every segment, dark rock below it
    for (const s of L.ground) {
      add(scene.add.tileSprite(s.x0, gy, s.x1 - s.x0, 129, 'rn_ground').setOrigin(0, 0).setDepth(-5));
      solid(s.x0, gy, s.x1 - s.x0, H - gy + 40, false);
    }
    add(scene.add.rectangle(-E, gy + 129, W + 2 * E, 900, 0x140a1b).setOrigin(0, 0).setDepth(-6));
    // platforms: only the top is solid
    for (const p of L.platforms) { const q = platPos(p); add(scene.add.image(q.x, q.y, KINDS[p.kind].key).setOrigin(0, 0).setDepth(-4)); solid(p.x0 + 2, p.y, p.w - 4, 7, true); }
    // the flag waves
    const fk = 'rn_flag';
    if (!scene.textures.exists(fk)) {
      const t = scene.textures.createCanvas(fk, FLAG.w * FLAG.frames, FLAG.h), c = t.getContext();
      for (let f = 0; f < FLAG.frames; f++) { drawFlag(c, f * FLAG.w, 0, f); t.add('f' + f, 0, f * FLAG.w, 0, FLAG.w, FLAG.h); }
      t.refresh();
    }
    const fl = add(scene.add.image(L.flag.x - FLAG.poleX, L.flag.y, fk, 'f0').setOrigin(0, 1).setDepth(-3)); let n = 0;
    add(scene.time.addEvent({ delay: 120, loop: true, callback: () => fl.setFrame('f' + (++n % FLAG.frames)) }));
  }
  out.destroy = () => { for (const o of objs.splice(0)) o.destroy ? o.destroy() : o.remove && o.remove(); for (const r of solids.splice(0)) r.destroy(); };
  out.regen = (seed) => { out.destroy(); make(seed ?? (Math.random() * 2 ** 31) >>> 0); return out.layout; };
  make(opt.seed ?? (Math.random() * 2 ** 31) >>> 0);
  return out;
}
