import { vfx } from '../fx/Effects.js';
import { Loading } from '../menu/Loading.js';
import { CHARACTER, STOCKS, UNITS } from '../config.js';
import { setupLayers } from '../camera/layers.js';
import { drawImpact, hasImpactStyle, IMPACT_MS } from '../fx/impactStyles.js';
import { LevelCamera, floorOnScreen } from '../camera/LevelCamera.js';
import { Offscreen } from '../ui/Offscreen.js';
import { Gates, GATE, worldSize } from '../levels/bigLevel.js';
import { FLOOR_H, BLAST, STAGES, DEFAULT_STAGE } from '../levels/arena.js';
import { preloadRuins, buildRuins } from '../levels/ruins.js';
import { Nav } from '../horde/nav.js';
import { buildDesert, HORIZON_ABOVE_BOTTOM } from '../levels/desert.js';
import { buildScorched, makeScorchedFire } from '../levels/scorched.js';
import { Clouds, CLOUD_KEYS } from '../levels/clouds.js';
import { extendPainted, extendChamber } from '../levels/extend.js';
import { Horde } from '../horde/Horde.js';
import { Skyforge } from '../skyforge/Skyforge.js';
import { preloadSkyforge, buildSky } from '../skyforge/stage.js';
import { matchState, makeFighters } from '../skyforge/state.js';
import { placeMap } from '../skyforge/rules.js';
import { HordeView } from '../horde/HordeNet.js';
import { AnimFx, preloadAnimFx } from '../fx/AnimFx.js';
import { ENEMY_SHEETS, EYE_FX } from '../horde/enemies.js';
import { Fighter } from '../entities/Fighter.js';
import { Match } from '../match/Match.js';
import { BotBrain, DummyBrain, InsaneBrain } from '../ai/Brain.js';
import { HATS, savedHat, hatById } from '../cosmetics/hats.js';
import { SKINS, savedSkin, savedCharacter, CHARACTER_LIST } from '../character/characters.js';
import { TouchControls } from '../input/TouchControls.js';
import { KeyboardControls } from '../input/KeyboardControls.js';
import { Sfx } from '../audio/Sfx.js';
import { MOVES, MOVESETS } from '../combat/moves.js';
import { ITEMS, savedItem, itemById } from '../items/items.js';
import { savedTraits, cleanTraits } from '../traits/traits.js';
import { EXPLOSIONS } from '../items/explosions.js';
import { Bomb } from '../items/Bomb.js';
import { Bottle, FirePatch } from '../items/Molotov.js';
import { Boomerang } from '../items/Boomerang.js';
import { YoYo } from '../items/YoYo.js';
import { WaterStream } from '../items/WaterStream.js';
import { RevDoor } from '../items/RevDoor.js';
import { FishHook } from '../items/FishHook.js';
import { Paint, PAINT_MODES } from '../items/Paint.js';
import { Twins } from '../entities/Twins.js';
import { MOLOTOV_FX } from '../items/molotovFx.js';
import { pixelText } from '../ui/PixelText.js';
import { prefs, buzz, strength } from '../menu/prefs.js';
import { isTwo } from '../menu/settings.js';
import { Wild } from '../wild/Wild.js';
import { World } from '../wild/world.js';
import { GAMES } from '../wild/rules.js';
import { Toy, TOY_MODES, useToy } from '../wild/toys.js';
import { anySeed, codeSeed, dailySeed } from '../wild/seed.js';
import { getRival, rivalShows } from '../wild/meta.js';

const FX_NAMES = ['small', 'big', 'slash', 'block'];      // hit effect sprites, see tools/fx/make_hit_fx.py
const INK = 0x14121a;   // cartoon outline colour
const T = 24;           // tile size
const JUMP_BLAST = 430; // how hard the blast jump / fire jump throws you up (the plain jump is 200): about 3x the height


/** A match. `this.view` = the screen, `this.arena` = the level: the same size in a small arena, or a level several screens wide with a scrolling camera (this.big, see levels/bigLevel.js). */
// the impact-frame styles (GameScene.impactFrame): stages play one after another, each is a flat bg colour, silhouette colour, line colour (fg) and how many lines / rings / cracks
const WHITE = 0xffffff, BLACK = 0x000000, RED = 0xff2d2d;
const IMPACT_KINDS = {
  heavy: { stages: [{ ms: 110, bg: BLACK, fg: WHITE, sil: WHITE, lines: 70, along: 0.65, cross: true, core: 24 }] },
  crit: { stages: [{ ms: 100, bg: WHITE, fg: BLACK, sil: BLACK, lines: 80, along: 0.8, cross: true, core: 26 }] },
  mega: { stages: [{ ms: 90, bg: BLACK, fg: WHITE, sil: WHITE, lines: 110, along: 0.7, cross: true, core: 30, rings: 1 }, { ms: 90, bg: WHITE, fg: BLACK, sil: BLACK, lines: 90, along: 0.7, cross: true, core: 34, rings: 2 }] },
  ko: { stages: [{ ms: 130, bg: BLACK, fg: WHITE, sil: WHITE, lines: 60, along: 0.4, cross: true, core: 28, rings: 1 }] },
  final: { stages: [{ ms: 90, bg: BLACK, fg: WHITE, sil: WHITE, lines: 90, along: 0.5, cross: true, core: 34, rings: 1 }, { ms: 80, bg: WHITE, fg: BLACK, sil: BLACK, lines: 90, along: 0.5, cross: true, core: 38, rings: 2, cracks: 9 }, { ms: 230, bg: BLACK, fg: RED, sil: WHITE, lines: 100, along: 0.5, cross: true, core: 46, rings: 3, cracks: 14 }] },
};

export class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  preload() {
    this.load.image('title', 'assets/ui/title.png');
    for (const k of ['wall_tile', 'ground_tile']) this.load.image(k, `assets/world/${k}.png`);
    for (const n of FX_NAMES) for (let i = 0; i < 3; i++) this.load.image(`fx_${n}_${i}`, `assets/fx/fx_${n}_${i}.png`);
    for (const [k, e] of Object.entries(EXPLOSIONS)) this.load.spritesheet('boom_' + k, e.file, { frameWidth: e.frameW, frameHeight: e.frameH });      // the bomb's blast and fire pillar
    for (const [k, e] of Object.entries({ fx_burst: MOLOTOV_FX.fire, fx_glass: MOLOTOV_FX.glass, fx_patch: MOLOTOV_FX.patch })) this.load.spritesheet(k, e.file, { frameWidth: e.frameW, frameHeight: e.frameH });      // the molotov's break
    for (const k of ENEMY_SHEETS) { this.load.spritesheet('en_' + k, `assets/enemies/${k}.png`, this.sheetFrame(k)); this.load.json('en_' + k + '_json', `assets/enemies/${k}.json`); }
    for (const k of EYE_FX) this.load.image('eyefx_' + k, `assets/fx/eye/${k}.png`);
    preloadRuins(this); preloadAnimFx(this); preloadSkyforge(this);                                                    // assets/fx/vfx strips + assets/ui/horde icons
    for (const k of CLOUD_KEYS) this.load.image('cloud_' + k, `assets/world/clouds/cloud_${k}.png`);
  }

  /** the frame size of an enemy sheet (the hand-made JSONs next to the PNGs say it too; these numbers are checked against them when the Horde starts) */
  sheetFrame(k) { return { zombie: { frameWidth: 64, frameHeight: 64 }, goblin: { frameWidth: 32, frameHeight: 32 }, hornet: { frameWidth: 56, frameHeight: 56 }, plane: { frameWidth: 40, frameHeight: 31 }, eye: { frameWidth: 64, frameHeight: 65 }, eye_boss: { frameWidth: 112, frameHeight: 113 }, spider_s: { frameWidth: 62, frameHeight: 54 }, spider_l: { frameWidth: 96, frameHeight: 79 }, slime: { frameWidth: 60, frameHeight: 64 }, bomber: { frameWidth: 54, frameHeight: 74 }, golem: { frameWidth: 173, frameHeight: 152 }, ghost: { frameWidth: 80, frameHeight: 82 } }[k]; }
  /** everything a hit can land on: the fighters, and in the Horde the enemies too (bombs, boomerangs, the yo-yo... all go through this) */
  get targets() { const l = this.targetsExtra ? this.bodies.concat(this.targetsExtra) : this.bodies; return this.horde ? l.concat(this.horde.enemies) : this.skyforge ? l.concat(this.skyforge.crew.list) : l; }
  /** the second bodies of the TWINS that are still in (src/entities/Twins.js), and every body a player has */
  get partners() { const l = []; for (const f of this.fighters) if (f.twins && f.twins.alive) l.push(f.twins.b); return l; }
  get bodies() { const p = this.partners, x = this.wild ? this.wild.extras : []; return p.length || x.length ? this.fighters.concat(p, x) : this.fighters; }
  /** the floor line under world x for something whose lowest point was at y: the arena's one floor, or in SKYFORGE whatever has been built there (far below the screen = nothing) */
  groundAt(x, y) { return this.skyforge ? this.skyforge.nav.floor(x, y) : this.arena.gy; }

  create() {
    this.netSession = this.game.net || null;                           // online match (src/net/NetSession.js): the host runs the fight, the guest shows it
    this.guest = !!this.netSession && !this.netSession.host;
    const sky = !this.netSession && /^sky/.test(this.game.settings.bot || '');      // SKYFORGE: floating islands, draft, build, one life (src/skyforge/)
    this.skyforge = null; this.wild = null; this.wildWorld = null; this.targetsExtra = null;
    const mode0 = this.netSession ? '' : this.game.settings.bot || '', isBoss = /^boss/.test(mode0), daily = mode0 === 'daily', party = isBoss ? null : /^party/.test(mode0) ? (GAMES[this.game.settings.party] ? this.game.settings.party : 'wild') : daily ? 'wild' : null;      // (src/wild: the party games, the daily world, the boss)
    const hzBot = !this.netSession && /^horde/.test(this.game.settings.bot || ''), st = STAGES[this.netSession ? this.netSession.stage : sky ? 'skyforge' : hzBot ? 'ruins' : party || isBoss ? 'wild' : this.game.settings.stage] || STAGES[DEFAULT_STAGE];      // the Horde is only played on the Moonlit Ruins, whatever map is picked      // chosen in the lobby (or ?stage= in the address)
    this.view = { w: this.scale.width, h: this.scale.height }; this.big = !!st.big; setupLayers(this);
    const skyMap = sky ? matchState(this.game, this.view).map : null, { w: W, h: H } = sky ? { w: skyMap.w, h: this.view.h } : this.big ? worldSize(this.view, !!this.netSession) : this.view;
    const gy = H - (st.floorH || (st.floorFrac ? Math.round(H * st.floorFrac) : FLOOR_H));    // ground top (the line you stand on)
    this.arena = { w: W, h: H, gy };
    this.sfx = this.game.sfx || (this.game.sfx = new Sfx()); this.sfx.width = W; this.sfx.ear = null; this.events.once('shutdown', () => { this.sfx.ear = null; });      // sound, made once and kept across rebuilds (like the touch controls)
    this.clouds = null; this.fire = null;
    this.cameras.main.setScroll(0, 0).setBackgroundColor('#000000');      // anything the stage does not cover is black, not the pale sky colour

    this.physics.world.setBounds(-1000, -1000, W + 2000, H + 2000);
    this.physics.world.setBoundsCollision(false, false, false, false);
    this.platforms = this.physics.add.staticGroup();

    let isles = null;
    if (st.look === 'skyforge') {
      isles = placeMap(skyMap, gy); buildSky(this, W, H, gy, isles);
    } else if (st.look === 'painted') {
      // the whole stage is drawn by code at exactly the screen's size: no mirroring, nothing extra to see. The ground is part
      // of the picture (no ground line); the floor itself is just an invisible solid.
      const key = 'stage_live';
      if (this.textures.exists(key)) this.textures.remove(key);
      const below = floorOnScreen(this.view, this.arena) - (H - gy), PH = H + below;      // on a touch screen the camera sits lower, so the picture goes on that far down
      const tex = this.textures.createCanvas(key, W, PH);
      const build = st.art === 'scorched' ? buildScorched : buildDesert;
      P.blit(build(W, H, gy, { sky: !st.clouds, below }), tex.getContext(), 0, 0); tex.refresh();
      this.add.image(0, 0, key).setOrigin(0, 0).setDepth(-20);
      extendPainted(this, key, W, PH, -20);                  // carried on past every edge, so the camera never shows the plain background
      if (st.clouds) {
        // clouds float between the sky and the mountains, so the scenery is drawn without its sky and the sky goes behind
        const skyKey = 'sky_live';
        if (this.textures.exists(skyKey)) this.textures.remove(skyKey);
        const sk = this.textures.createCanvas(skyKey, W, PH);
        P.blit(build(W, H, gy, { below }), sk.getContext(), 0, 0); sk.refresh();
        this.add.image(0, 0, skyKey).setOrigin(0, 0).setDepth(-22);
        extendPainted(this, skyKey, W, PH, -22);
        this.clouds = new Clouds(this, W, H - HORIZON_ABOVE_BOTTOM, -21, st.cloudTint ?? null);
      }
      if (st.art === 'scorched') {
        // the fire is the one animated part: redrawn ~12 times a second onto its own clear layer in front of the scenery
        const fk = 'fire_live';
        if (this.textures.exists(fk)) this.textures.remove(fk);
        const ft = this.textures.createCanvas(fk, W, H);
        this.add.image(0, 0, fk).setOrigin(0, 0).setDepth(-19);
        this.fire = { tex: ft, buf: new P.Buf(W, H), maker: makeScorchedFire(W, H), acc: 1, t: 0 };
      }
      this.addSolid(-300, gy, W + 600, H - gy + 40);        // runs past the edges so you walk off the side (and lose a stock) instead of dropping
    } else if (st.look === 'ruins') {
      // MOONLIT RUINS: parallax sky / moon / pillars, the ground and the floating platforms, all from a seed (?seed=123 in the address to replay one; online games always use the same map)
      const q = Number(new URLSearchParams(location.search).get('seed'));
      this.ruins = buildRuins(this, W, H, gy, { view: this.view.w, margin: this.big ? GATE.width + 16 : 14, seed: this.netSession ? this.netSession.loadout.seed || 20260101 : q > 0 ? q : (Math.random() * 2 ** 31) >>> 0 });
    } else if (st.look === 'wild') {
      // a made-up world out of a seed (src/wild/world.js). Online it stands still, so every screen has the same one. ?world=CODE replays one
      const code = new URLSearchParams(location.search).get('world'), seed = this.netSession ? this.netSession.loadout.seed || 20260101 : daily ? dailySeed() : code && !this.game.usedCode ? codeSeed(code) : anySeed();
      const G0 = party && GAMES[party] ? GAMES[party] : null; this.wildWorld = new World(this, W, H, gy, { seed, still: !!this.netSession, low: floorOnScreen(this.view, this.arena), ...(isBoss ? { biome: 'notebook', shape: 'flat' } : G0 ? G0.opt : {}) });
      if (G0 && G0.walls) { this.addSolid(-40, -200, 40, H + 260); this.addSolid(W, -200, 40, H + 260); }
    } else {
      // back wall: white tiles over the whole view. Tile seams land on y = gy + 24k, matching the floor.
      extendChamber(this, W, gy, FLOOR_H, T, INK);        // the tiles carry on well past the blast zones in all four directions
      this.addSolid(0, gy, W, FLOOR_H + 40);
    }

    if (st.walls) {                         // closed room: solid walls and ceiling right at the edges of the screen
      this.addSolid(-40, -40, 40, H + 80);                // left
      this.addSolid(W, -40, 40, H + 80);                  // right
      this.addSolid(-40, -40, W + 80, 40);                // ceiling
    }
    this.open = !st.walls;

    this.titleImg = this.uiAdd.image(Math.floor((this.view.w - 35) / 2), 10, 'title').setOrigin(0, 0).setDepth(50);

    // --- fighters: you (touch / keyboard) and an opponent driven by a brain (?bot=easy|normal|hard, or ?bot=dummy for a punching bag) ---
    this.standY = gy - (CHARACTER.feetRow - CHARACTER.frame / 2) - 1;
    const which = this.netSession ? 'online' : this.game.settings.bot === 'online' ? 'normal' : this.game.settings.bot === 'hordenet' ? 'horde' : this.game.settings.bot || 'normal';
    this.horde = null; this.isHorde = which === 'horde' || which === 'horde2' || (!!this.netSession && this.netSession.loadout.mode === 'horde');
    this.two = isTwo(which);                                          // local 2-player: a second human on the same keyboard, no brain
    this.brain = sky || this.two || this.isHorde || this.netSession ? null : isBoss ? null : ((lv) => (lv === 'dummy' ? new DummyBrain() : lv === 'insane' ? new InsaneBrain() : new BotBrain({ easy: 0.2, normal: 0.5, hard: 0.85 }[lv] ?? 0.5)))(party ? this.game.settings.partyDiff || 'normal' : which);
    const lo = this.netSession ? this.netSession.loadout : null;       // online: everybody's colour, hat, item and fighter were swapped in the room: { players: [...], mode: 'ffa' | 'teams' }
    this.teams = !!lo && lo.mode === 'teams' && lo.players.length === 4;      // 2v2: players 1+2 against 3+4
    if (sky) { this.botRoll = null; this.fighters = makeFighters(this, this.game.sf, isles.isles, this.standY, gy); }
    else if (lo) {
      const n = lo.players.length;
      this.fighters = lo.players.map((pl, i) => { const x = Math.round(this.big ? W / 2 + (i - (n - 1) / 2) * 96 : W * (i + 1) / (n + 1)); return new Fighter(this, x, this.standY, { name: 'P' + (i + 1), colors: SKINS[pl.skin], facing: x < W / 2 ? 1 : -1, character: pl.character, hat: hatById(pl.hat), item: itemById(pl.item), traits: cleanTraits(pl.traits) }); });
    } else {
      this.skinIx = savedSkin();                       // your colour (remembered); the opponent gets another one
      // the opponent's look is rolled once; a REMATCH reuses exactly the same colour, fighter, hat and item (this.game.rematchLoad is set by Match.go)
      const rival = !this.two && !isBoss && (/^(easy|normal|hard|insane)$/.test(which) || party) && !(this.game.rematchLoad && !this.game.rematchLoad.roll.rival) && (this.game.rematchLoad || rivalShows()) ? getRival() : null;      // every third match or so the bot is your rival (src/wild/meta.js)
      const re = this.game.rematchLoad && this.game.rematchLoad.bot === which ? this.game.rematchLoad : null; this.game.rematchLoad = null;
      const roll = re ? re.roll : { skin: [1, 2, 3, 4, 5, 6, 7, 0].filter((i) => i !== this.skinIx)[Math.floor(Math.random() * 7)], character: CHARACTER_LIST[Math.floor(Math.random() * CHARACTER_LIST.length)].id, hat: Math.random() < 0.7 ? HATS[Math.floor(Math.random() * HATS.length)] : null, item: ITEMS[Math.floor(Math.random() * ITEMS.length)] };
      if (rival && !re) { const q = (n, l) => l[(rival.seed >> n) % l.length]; Object.assign(roll, { rival: rival.name, character: q(2, CHARACTER_LIST).id, hat: q(5, HATS), item: q(8, ITEMS), skin: rival.skin === this.skinIx ? (rival.skin + 1) % 8 : rival.skin }); }
      this.rival = roll.rival && rival && rival.name === roll.rival ? rival : null;
      this.botRoll = roll; this.botWhich = which;
      this.botSkinIx = this.two ? savedSkin(2) : roll.skin;
      if ((this.two || lo) && this.botSkinIx === this.skinIx) this.botSkinIx = (this.skinIx + 1) % SKINS.length;      // never two of the same colour
      const p1 = new Fighter(this, Math.floor(W / 2) - 80, this.standY, { name: 'P1', colors: SKINS[this.skinIx], facing: 1, character: lo ? lo.p1.character : savedCharacter(1), hat: lo ? hatById(lo.p1.hat) : savedHat(), item: lo ? itemById(lo.p1.item) : savedItem(1), traits: lo ? cleanTraits(lo.p1.traits) : savedTraits(1) });      // your hat is picked in the lobby; the bot wears a random one (or none) each match
      const p2 = new Fighter(this, Math.floor(W / 2) + 80, this.standY, { name: this.two || lo ? 'P2' : which === 'dummy' ? 'DUMMY' : this.rival ? this.rival.name : 'BOT', colors: SKINS[this.botSkinIx], facing: -1, character: lo ? lo.p2.character : this.two ? savedCharacter(2) : roll.character, hat: lo ? hatById(lo.p2.hat) : this.two ? savedHat(2) : roll.hat, item: lo ? itemById(lo.p2.item) : this.two ? savedItem(2) : which === 'dummy' ? null : roll.item, traits: lo ? cleanTraits(lo.p2.traits) : this.two ? savedTraits(2) : null });
      const alone = (this.isHorde || isBoss) && !this.two; this.fighters = alone ? [p1] : [p1, p2]; if (this.rival) p2.epi = `${this.rival.name} ${this.rival.epi}`;
      if (alone) p2.destroy();
    }
    this.player = this.fighters[0]; this.bot = this.fighters[1];
    if (this.isHorde) this.fighters.forEach((f) => { f.hordePower = 1; });      // Horde: every human is on one team (team 0, set just below): no friendly fire
    this.fighters.forEach((f, i) => { f.slot = i; f.team = this.isHorde || isBoss ? 0 : this.teams ? (i < 2 ? 0 : 1) : f.uid; });      // (alone, every fighter is his own team)
    if (this.fighters.length > 2 || this.isHorde || isBoss) this.titleImg.setVisible(false);      // (the HUD of 3 or 4 fighters uses the whole top)
    this.slotBrains = {};                                              // online: a player who left is played by a bot from then on
    this.tags = this.fighters.length > 2 ? this.fighters.map((f) => this.add.image(0, 0, pixelText(this, 'P' + (f.slot + 1), this.teams ? (f.team ? [255, 150, 60] : [90, 160, 255]) : [244, 246, 250], 1, 1)).setOrigin(0.5, 1).setDepth(54)) : null;
    for (const f of this.fighters) this.physics.add.collider(f, this.platforms);
    for (const f of this.fighters) if (f.character.twins) new Twins(this, f);      // (he hangs on f.twins)
    this.slow = 1; this.freezeT = 0;
    this.bombs = []; this.patches = []; this.bombId = 0;                                   // bombs in the world (the host simulates them, the guest shows them)
    for (const [k, e, loop] of [['fx_burst', MOLOTOV_FX.fire, 0], ['fx_glass', MOLOTOV_FX.glass, 0], ['fx_patch', MOLOTOV_FX.patch, 1]]) {
      const an = loop ? 'fx_patch_loop' : k + '_play'; if (!this.anims.exists(an)) this.anims.create({ key: an, frames: this.anims.generateFrameNumbers(k, { start: 0, end: e.frames - 1 }), frameRate: e.fps, repeat: loop ? -1 : 0 });
    }
    for (const [k, e] of Object.entries(EXPLOSIONS)) if (!this.anims.exists('boom_' + k)) this.anims.create({ key: 'boom_' + k, frames: this.anims.generateFrameNumbers('boom_' + k, { start: 0, end: e.frames - 1 }), frameRate: e.fps, repeat: 0 });
    if (this.guest) this.fighters.forEach((f) => f.makePuppet());     // online guest: the fighters only show what the host says
    this.gates = this.big && !sky ? new Gates(this) : null; this.meIx = this.netSession ? Math.max(0, this.netSession.me || 0) : 0;
    this.camera = new LevelCamera(this, !this.big ? 'fixed' : this.two ? 'group' : 'follow'); this.camera.update(1 / 60);
    this.boss = isBoss; this.match = new Match(this, this.fighters, { client: this.guest });
    this.afx = new AnimFx(this);                                          // the sprite-sheet effects (parry ring, daze stars, glints, warnings...)
    if (this.isHorde) { this.nav = new Nav(this); this.horde = this.guest ? new HordeView(this) : new Horde(this); }

    this.touch = this.game.touch || (this.game.touch = new TouchControls());   // own layer, own scale, drawn over the game (made once, kept across rebuilds)
    this.touch.setPlayers(this.two ? 2 : 1);
    this.jpN = 0; this.hpN = 0; this.spN = 0;                                  // local 2-player on a touch screen: a second set of controls at the top
    this.keyboard = new KeyboardControls(this, this.two ? 'p1' : 'solo');
    this.keyboard2 = this.two ? new KeyboardControls(this, 'p2') : null;
    if (sky) this.skyforge = new Skyforge(this, isles);

    if (this.netSession) { this.netTag = this.uiAdd.image(4, this.scale.height - 4, pixelText(this, 'RELAY', [255, 200, 90], 2, 1)).setOrigin(0, 1).setDepth(70).setAlpha(0.8); this.tagShown = 'RELAY'; }
    const after = (t, delta) => { this.camera.update(Math.min(0.1, delta / 1000)); this.sfx.ear = this.big ? this.camera.rect : null; if (this.offscreen) this.offscreen.update(); };      // (after the physics have moved everybody, so the camera never lags a frame behind)
    this.events.on('postupdate', after); this.events.once('shutdown', () => this.events.off('postupdate', after));
    this.offscreen = this.big && this.fighters.length > 1 ? new Offscreen(this) : null;
    this.setupQol();
    this.wild = new Wild(this, { stage: st === STAGES.skyforge ? 'skyforge' : Object.keys(STAGES).find((k) => STAGES[k] === st) || 'chamber', party, boss: isBoss, daily, rival: this.rival || null }); this.rival = null;
    if (this.netSession) { this.netSession.scene = this; if (this.netSession.host) this.netSession.attachHost(this); }
    // the screen size changed (rotation, resize): rebuild the room to the new size. (Online the arena has a fixed size, so there is nothing to rebuild.)
    this.game.keepSize = !this.netSession;      // the match keeps this size until it is left: fullscreen, a turn of the phone or a resized window never restart it (main.js)
  }

  /** quality of life: settings gates, the YOU arrow, the combo hint, training readout, ping, vibration, pause menu (all local to this device) */
  setupQol() {
    const cam = this.cameras.main, shake = cam.shake.bind(cam);
    cam.shake = (dur, i, ...r) => { if (this.farAway()) return; const k = strength(prefs.shake); if (k > 0) shake(dur, i * k, ...r); };       // (wrapped BEFORE the online recorder, so the host still sends the full event and each phone applies its own setting)
    const flash = this.match.flash.bind(this.match);
    this.match.flash = (a, ...r) => { if (this.farAway()) return; const k = strength(prefs.flash); if (k > 0) flash(a * k, ...r); };
    this.itemRandom = prefs.itemMode === 'random';
    this.seenPct = 0; this.seenDead = false; this.pingT = 0; this.ping = -1; this.kc = false;
    const many = this.fighters.length > 2;
    this.youImg = many ? this.add.image(0, 0, pixelText(this, 'YOU', [255, 236, 40], 1, 1)).setOrigin(0.5, 1).setDepth(72) : null;
    this.hintImg = this.add.image(0, 0, pixelText(this, 'HOLD GUARD!', [255, 236, 40], 2, 1)).setOrigin(0.5, 1).setDepth(75).setVisible(false);
    this.training = !this.netSession && !this.two && this.game.settings.bot === 'dummy';
    if (this.training) {                                               // the punching bag: endless stocks, a readout of the combo and the damage
      this.fighters.forEach((f) => { f.stocks = 99; });
      this.trainImg = this.uiAdd.image(this.scale.width / 2, 6, pixelText(this, 'TRAINING', [255, 236, 40], 2, 1)).setOrigin(0.5, 0).setDepth(70).setAlpha(0.85);
      this.readImg = this.uiAdd.image(this.scale.width / 2, 24, pixelText(this, 'HITS 0   BEST 0', [244, 246, 250], 2, 1)).setOrigin(0.5, 0).setDepth(70); this.readKey = ''; this.bestCombo = 0; this.cmb = 0; this.cmbT = 0;
    }
    this.rKey = this.input.keyboard.addKey('R'); this.lKey = this.input.keyboard.addKey('L');      // on the results screen: R = rematch, L = back to the lobby
    this.edgeG = this.uiAdd.graphics().setDepth(85); this.edge = [];                  // screen-edge tension sparks (150%+)
    Loading.hide();
    const pm = this.game.pauseMenu; if (pm) { pm.attach(this); this.events.once('shutdown', () => pm.detach()); }
  }
  /** called every frame for the extras above */
  qolTick(rdt) {
    const me = this.fighters[this.meIx]; if (!me) return;
    if (me.percent > this.seenPct + 0.01) buzz(me.chain >= 3 ? 40 : 22);        // a hit you take
    this.seenPct = me.percent;
    if (me.dead && !this.seenDead) buzz(160); this.seenDead = me.dead;           // a K.O.
    if (this.youImg) this.youImg.setPosition(Math.round(me.x), Math.round(me.y - 34 + Math.sin(this.time.now / 160) * 2)).setVisible(!me.dead && this.match.state !== 'over');
    const stuck = !me.dead && me.stun > 0 && (me.chain || 0) >= 4 && this.match.state !== 'over';
    this.hintImg.setVisible(stuck).setPosition(Math.round(me.x), Math.round(me.y - 40));
    if (this.training) {
      const foe = this.fighters.find((f) => f !== me); let c = me.combo.count; for (const f of this.fighters) if (f !== me) c = Math.max(c, f.chain || 0);
      if (c > 0) { this.cmb = c; this.cmbT = 1.4; } else if ((this.cmbT -= rdt) <= 0) this.cmb = 0;
      this.bestCombo = Math.max(this.bestCombo, this.cmb);
      const key = `HITS ${this.cmb}   BEST ${this.bestCombo}   DAMAGE ${Math.round(foe ? foe.percent : 0)}%`; if (key !== this.readKey) { this.readKey = key; this.readImg.setTexture(pixelText(this, key, [244, 246, 250], 2, 1)); }
      if (foe && foe.percent > 250) foe.percent = 0;
    }
    this.edgeTick(rdt);
    if (!this.kc && this.match.state === 'finish') this.killcam();
    if (this.guest) { this.pingT -= rdt; if (this.pingT <= 0) { this.pingT = 2; this.netSession.client.send({ k: 'ping', t: Math.round(performance.now()) }); } }
  }
  /** SCREEN-EDGE TENSION: once anybody is past 150% a faint red-orange glow breathes along the left and right edges and a few sparks crawl up them. Stronger the higher the highest percent. */
  edgeTick(rdt) {
    const g = this.edgeG; if (!g) return; g.clear();
    const live = this.fighters.filter((f) => !f.dead), top = live.length ? Math.max(...live.map((f) => f.percent)) : 0;
    if (top < 150 || this.match.state === 'over') { this.edge.length = 0; return; }
    const k = Math.min(1, (top - 150) / 120), W = this.scale.width, H = this.scale.height, t = this.time.now / 1000, pulse = 0.5 + 0.5 * Math.sin(t * (4 + 4 * k));
    const col = k > 0.5 ? 0xff3a1e : 0xff8a1e;
    for (let i = 0; i < 4; i++) { const a = (0.05 + 0.04 * pulse + 0.04 * k) * (1 - i / 4); g.fillStyle(col, a); g.fillRect(i * 3, 0, 3, H); g.fillRect(W - i * 3 - 3, 0, 3, H); }
    if (Math.random() < rdt * (4 + 14 * k) && this.edge.length < 16) this.edge.push({ side: Math.random() < 0.5 ? 0 : 1, y: H * (0.2 + 0.7 * Math.random()), life: 0.35 + Math.random() * 0.3, vy: -(20 + Math.random() * 40) });
    for (const e of this.edge) {
      e.life -= rdt; e.y += e.vy * rdt; const x = e.side ? W - 2 - Math.round(Math.random() * 3) : 1 + Math.round(Math.random() * 3), a = Math.min(1, e.life * 3);
      g.fillStyle(0xffffff, a * 0.8).fillRect(x, Math.round(e.y), 1, 3); g.fillStyle(col, a * 0.7).fillRect(x + (e.side ? -1 : 1), Math.round(e.y) + 1, 1, 2);
    }
    this.edge = this.edge.filter((e) => e.life > 0);
  }
  /** CRITICAL SPARK: the burst on a 5th-hit finisher or a heavy hit: a ring, a star of sparks, a crack of sound */
  critBurst(px, py, dir, fin) {
    this.vfx('ring', px, py, dir, fin ? 36 : 24, fin ? 1 : 0);
    this.spark(px, py, fin ? [[255, 255, 255], [255, 210, 60], [255, 120, 40]] : [[255, 255, 255], [255, 226, 96]], fin ? 16 : 9);
    this.sfx.play('critPop', { x: px, vol: fin ? 1.1 : 0.8 });
    if (fin) this.cameras.main.shake(140, 0.006);
  }
  /** the last K.O.: a short punch-in on where it happened, back to normal before the results */
  killcam() {
    this.kc = true; if (strength(prefs.shake) === 0) return;
    const f = this.match.loser || this.fighters.find((o) => o.dead); if (!f) return;
    if (!this.big || this.camera.sees(f.x, null, 80)) this.camera.closeUp(f.x, f.y);
  }
  /** the stretch of the level that matters around x: the whole arena, or on the big level about one screen of it (planes and the flying boss turn round at its ends) */
  zone(x) { const W = this.arena.w; if (!this.big) return { x0: 0, x1: W }; const h = 290, c = Math.max(h, Math.min(W - h, x)); return { x0: c - h, x1: c + h }; }
  /** true when the effect that has just been drawn is far outside this screen: its shake, flash and hit-stop are not for us (big level only; every player's device decides for itself) */
  farAway() { const a = this.fxAt; return this.big && !!a && this.time.now - a.t < 40 && !this.camera.sees(a.x, null, 60); }
  /** the pause menu: offline it stops the game; online the match keeps running behind it */
  pauseGame(on) { if (this.netSession) return; if (on && this.sys.isActive()) this.scene.pause(); else if (!on && this.sys.isPaused()) this.scene.resume(); }
  /** QUIT in the pause menu */
  quitMatch() {
    this.game.keepSize = false;
    if (this.netSession) { this.match.restarting = true; this.match.leave(); if (this.netSession.host) this.netSession.client.send({ k: 'lobby' }); this.setSlow(1); this.netSession.end(); this.scene.start('LobbyScene'); return; }
    this.match.restarting = true; this.match.leave(); this.setSlow(1); if (this.sys.isPaused()) this.scene.resume(); this.scene.start('LobbyScene');
  }
  /** a fresh random item (ITEM EACH LIFE) */
  rerollItem(f) { f.junky = false; const it = ITEMS[Math.floor(Math.random() * ITEMS.length)]; if (!it) return; f.item = it; f.specialCd = 0; this.match.refreshItem(f); }

  /** the height of the floor under world x for something standing at height y (null = nothing there: an edge or a gap). OCTO's tentacles use it */
  floorAt(x, y) {
    let best = null;
    for (const r of this.platforms.getChildren()) { const b = r.body; if (!b || x < b.left || x > b.right || b.top < y - 9) continue; if (best == null || b.top < best) best = b.top; }
    return best;
  }
  /**
   * IMPACT FRAME (a manga / anime hit frame): the screen cuts to a flat colour for a blink, the fighters turn into solid silhouettes and speed lines burst out of the point of impact.
   * Used for hits that send someone flying and for every K.O. (src/net/NetSession.js sends it to the guests too). `kind` picks the style (see IMPACT_KINDS):
   *   heavy = black + white lines (a launch)   crit = INVERTED white + black lines (diamond sword crit)   mega = a huge launch: 2 frames + shock rings
   *   ko = a K.O.: burst + ring at the blast point   final = the K.O. that ends the match: black, then inverted, then red with shattered cracks
   * It is drawn on the HUD layer, in SCREEN pixels (under the numbers), so it always covers the whole screen, however far the camera has zoomed out or moved.
   * Respects the FLASHES setting: off = none, low = shorter, no white (inverted) frames.
   */
  impactFrame(x, y, dir = 1, kind = 'heavy', who = null) {      // who = { s: style id, a: attacker's seat, v: victim's seat, n: damage %, c: combo }
    if (this.big && !this.camera.sees(x, null, 40)) return;                       // (somewhere else on the big level)
    if (kind === true) kind = 'final'; else if (!kind) kind = 'heavy';
    const lv = strength(prefs.flash); if (lv === 0) return;
    if (this.impactOn) { if (kind !== 'final') return; this.impactKill(); }       // the final K.O. always wins over a hit frame that is still showing
    if (who && hasImpactStyle(who.s)) { this.styledImpact(x, y, dir, kind, who, lv); return; }
    const K = IMPACT_KINDS[kind] || IMPACT_KINDS.heavy;
    let stages = K.stages; if (lv < 1) stages = stages.filter((s) => s.bg !== 0xffffff).map((s) => ({ ...s, ms: s.ms * 0.7 }));
    if (!stages.length) stages = IMPACT_KINDS.heavy.stages;
    this.impactOn = true; let objs = [], timer = 0;
    const Q = this.camera.rect, Z = this.camera.z, W = this.scale.width + 40, H = this.scale.height + 40, X0 = -20, Y0 = -20, R = Math.hypot(W, H), rnd = (a, b) => a + Math.random() * (b - a);
    x = Math.round((x - Q.x) * Z); y = Math.round((y - Q.y) * Z);                // from here on: screen pixels
    const clear = () => { objs.forEach((o) => o.destroy()); objs = []; };
    this.impactKill = () => { clearTimeout(timer); clear(); this.impactOn = false; };
    const draw = (S) => {
      const add = (o) => { objs.push(o); return o; }, ink = S.fg;
      add(this.uiAdd.rectangle(X0, Y0, W, H, S.bg, 1).setOrigin(0, 0).setDepth(40));
      for (const f of this.fighters) { if (f.dead || !f.visible) continue; add(this.uiAdd.image((f.x - Q.x) * Z, (f.y - Q.y) * Z, f.texKey).setScale(Z).setFlipX(f.flipX).setDepth(45).setTintFill(S.sil)); }
      const g = add(this.uiAdd.graphics().setDepth(50)); g.fillStyle(ink, 1);
      const spike = (a, r0, r1, w) => { const c = Math.cos(a), s = Math.sin(a); g.fillTriangle(x + c * r0 - s * w, y + s * r0 + c * w, x + c * r0 + s * w, y + s * r0 - c * w, x + c * r1, y + s * r1); };
      const base = dir > 0 ? 0 : Math.PI;
      for (let i = 0; i < S.lines; i++) { const along = Math.random() < S.along; const a = along ? base + rnd(-0.5, 0.5) : rnd(0, Math.PI * 2); spike(a, rnd(14, 60), rnd(R * 0.35, R * (along ? 1.1 : 1)), rnd(1, along ? 5 : 3)); }
      for (let i = 0; i < 26; i++) spike(rnd(0, Math.PI * 2), rnd(6, 20), rnd(40, 120), rnd(1, 3));
      if (S.cross) { g.fillRect(X0, Math.round(y) - 1, W, 3); g.fillRect(Math.round(x) - 1, Y0, 3, H); }
      g.fillCircle(x, y, S.core); for (let i = 0; i < 14; i++) spike(rnd(0, Math.PI * 2), 18, rnd(36, 70), rnd(2, 5));
      if (S.rings) { g.lineStyle(S.rings > 1 ? 5 : 4, ink, 1); for (let i = 1; i <= S.rings; i++) g.strokeCircle(x, y, 46 + i * 46); }
      if (S.cracks) for (let i = 0; i < S.cracks; i++) {                    // shattered-glass cracks: jagged lines out of the impact
        let a = rnd(0, Math.PI * 2), px = x, py = y; g.lineStyle(rnd(2, 4), ink, 1); g.beginPath(); g.moveTo(px, py);
        for (let j = 0; j < 7; j++) { a += rnd(-0.45, 0.45); const d = rnd(30, 90); px += Math.cos(a) * d; py += Math.sin(a) * d; g.lineTo(px, py); }
        g.strokePath();
      }
    };
    const total = stages.reduce((n, s) => n + s.ms, 0); this.hitStop(total / 1000);
    let i = 0; const next = () => { clear(); if (i >= stages.length) { this.impactOn = false; return; } const S = stages[i++]; draw(S); timer = setTimeout(next, S.ms); };
    next();
  }
  /** who an impact frame is about: the style is the one the attacker picked */
  impactWho(att, vic) {
    const seat = (b) => this.fighters.findIndex((f) => f === b || (f.twins && f.twins.b === b));      // (either of the TWINS counts as his player)
    return { s: (att && att.traits && att.traits.impact) || 'classic', a: seat(att), v: seat(vic), n: Math.round((vic && vic.percent) || 0), c: (att && att.combo && att.combo.count) || 0 };
  }
  /** the picked impact frame (src/fx/impactStyles.js), painted over the whole screen and redrawn every few milliseconds */
  styledImpact(x, y, dir, kind, who, lv) {
    const W = this.scale.width, H = this.scale.height, Q = this.camera.rect, Z = this.camera.z, key = 'impact_fx';
    if (this.textures.exists(key)) this.textures.remove(key);
    const tex = this.textures.createCanvas(key, W, H), ctx = tex.getContext(), img = this.add.image(0, 0, key).setOrigin(0, 0).setDepth(45);
    img.cameraFilter = this.cameras.main.id;
    const pic = (f) => (f && this.textures.exists(f.texKey) ? { img: this.textures.get(f.texKey).getSourceImage(), flip: f.flipX } : null);
    const att = this.fighters[who.a], vic = this.fighters[who.v];
    const real = this.fighters.filter((f) => !f.dead && f.visible).map((f) => ({ ...pic(f), x: (f.x - Q.x) * Z, y: (f.y - Q.y) * Z, s: Z }));
    const snap = (p) => { if (!p) return null; const t = document.createElement('canvas'); t.width = p.img.width; t.height = p.img.height; t.getContext('2d').drawImage(p.img, 0, 0); return { ...p, img: t }; };
    const o = {
      style: who.s, kind, W, H, dir, n: who.n, combo: who.c, dim: lv < 1, x: Math.max(20, Math.min(W - 20, (x - Q.x) * Z)), y: Math.max(20, Math.min(H - 20, (y - Q.y) * Z)),
      att: snap(pic(att)), vic: snap(pic(vic)), real: real.map((p) => ({ ...p, ...snap(p) })),
      text: (str, rgb, k) => this.textures.get(pixelText(this, str, rgb, k, 0)).getSourceImage(),
    };
    const total = IMPACT_MS[kind] * (lv < 1 ? 0.7 : 1), STEP = 70; let t = 0, timer = 0, seed = Math.floor(Math.random() * 1e6);
    const clear = () => { clearTimeout(timer); img.destroy(); this.impactOn = false; };
    this.impactOn = true; this.impactKill = clear; this.hitStop(total / 1000);
    const next = () => {
      if (t >= total || !img.scene) { clear(); return; }
      drawImpact(ctx, { ...o, k: t / total, seed: seed += 97 }); tex.refresh(); t += STEP; timer = setTimeout(next, Math.min(STEP, total));
    };
    next();
  }
  /** an invisible collision box (solid) */
  addSolid(x, y, w, h) {
    const r = this.add.rectangle(x, y, w, h, 0x000000, 0).setOrigin(0, 0);
    this.physics.add.existing(r, true);
    this.platforms.add(r);
    return r;
  }

  update(time, delta) {
    const rdt = delta / 1000;
    const frozen = this.freezeT > 0; this.freezeT = Math.max(0, this.freezeT - rdt);       // hit-stop: the whole fight freezes for a blink when a hit lands
    if (frozen !== this.physics.world.isPaused) frozen ? this.physics.world.pause() : this.physics.world.resume();
    const dt = frozen ? 0 : Math.min(rdt, 0.05) * this.slow;      // rdt = real time, dt = game time (slowed during slow motion)
    this.keyboard.update(dt); if (this.keyboard2) this.keyboard2.update(dt);
    if (this.clouds) this.clouds.update(dt);
    if (this.fire) {
      const f = this.fire; f.t += dt * 5.5; f.acc += dt;
      if (f.acc >= 1 / 12) { f.acc = 0; f.buf.px.fill(0); f.maker.draw(f.buf, f.t); P.blit(f.buf, f.tex.getContext(), 0, 0); f.tex.refresh(); }
    }
    const [p1, p2] = this.fighters;
    if (this.horde) this.horde.update(dt, rdt);
    this.dazeTick(dt); this.afx.frame(); this.wild.update(rdt, dt);
    if (this.skyforge) { const hold = this.skyforge.update(rdt, dt); if (hold) { this.twinStep(dt); this.updateTags(); return; } }
    if (this.netSession) this.updateNetTag();
    this.updateTags();
    if (this.guest) { this.updateGuest(rdt, dt); return; }
    // Only the win screen needs these. Reading a one-shot press USES IT UP, so reading them during the fight stole the jump press from the fighter.
    const over = this.match.state === 'over';
    const kb = this.keyboard2 ? [this.keyboard, this.keyboard2] : [this.keyboard];
    const rk = over && Phaser.Input.Keyboard.JustDown(this.rKey), lk = over && Phaser.Input.Keyboard.JustDown(this.lKey);
    this.match.pressed = rk || over && (this.touch.hitPressed || this.touch.jumpPressed || (this.touch.p2 && (this.touch.p2.hitPressed || this.touch.p2.jumpPressed)) || kb.some((k) => k.hitPressed || k.jumpPressed));
    this.match.lobbyKey = lk || over && kb.some((k) => k.guardPressed);
    if (this.brain) { const foe = this.wild.aim(p2, p1); this.brain.think(p2, foe, dt, this.arena); if (dt > 0) this.wild.steer(this.brain, p2, foe); }
    for (const b of this.bombs) b.update(this.skyforge ? dt * this.skyforge.pace(b.x, b.y) : dt);      // (SKYFORGE's time bubble)
    this.bombs = this.bombs.filter((b) => { if (b.dead) b.destroy(); return !b.dead; });
    for (const p of this.patches) p.update(dt);
    this.patches = this.patches.filter((p) => { if (p.dead) p.destroy(); return !p.dead; });
    if (this.netSession) {                                              // online: the host plays slot 0, every other slot is a guest's pad (or a bot, once that guest has left)
      this.fighters.forEach((f, i) => {
        if (i === 0) { f.step([this.touch, this.keyboard], dt); return; }
        const br = this.slotBrains[i]; if (br) br.think(f, this.nearestFoe(f), dt, this.arena);
        f.step([br || this.netSession.pads[i]], dt);
      });
    } else if (this.skyforge) this.skyforge.drive(dt);
    else {
      p1.step([this.touch, this.keyboard], dt);
      if (p2) p2.step(this.two ? [this.keyboard2, this.touch.p2] : [this.brain], dt);
    }
    this.twinStep(dt);
    if (this.gates) for (const f of this.fighters) this.gates.fighter(f);
    const all = this.bodies; if (this.match.fighting && !frozen) this.wild.fight.clashCheck(all); if (this.targetsExtra && this.match.fighting && !frozen) for (const a of all) for (const v of this.targetsExtra) this.resolve(a, v);
    if (this.match.fighting && !frozen) for (const a of all) for (const v of all) if (a !== v && a.team !== v.team) this.resolve(a, v);
    this.showCombos(); this.qolTick(rdt);
    this.match.update(rdt);
    if (this.netSession) this.netSession.hostTick(this);
  }

  twinStep(dt) { for (const f of this.fighters) if (f.twins) f.twins.step(dt); }
  /** the nearest fighter that is not on his team and still in the game (what a bot aims at) */
  nearestFoe(me) {
    let best = null, bd = 1e9;
    for (const f of this.fighters) { if (f === me || f.dead || f.team === me.team) continue; const d = Math.abs(f.x - me.x); if (d < bd) { bd = d; best = f; } }
    return best || this.fighters.find((f) => f !== me) || me;
  }
  /** each fighter shows how long a combo the others are landing on him */
  showCombos() { for (const f of this.fighters) f.showCombo(Math.max(0, ...this.fighters.filter((o) => o !== f && o.team !== f.team).map((o) => o.combo.count))); }
  /** 'P2' tags over the heads when more than two fight (blue / orange in teams) */
  updateTags() { if (this.tags) this.fighters.forEach((f, i) => this.tags[i].setPosition(Math.round(f.x), Math.round(f.y - 24)).setVisible(!f.dead && this.match.state !== 'over')); }
  /** online host: a guest left. Their fighter is played by a bot from now on */
  onSlotLeft(slot) {
    const f = this.fighters[slot]; if (!f || this.slotBrains[slot] || f.gone) return;
    if (this.horde) {                                                  // HORDE: no bot takes over, he is simply out (and the waves get easier again) until he comes back
      const over = this.match.state === 'over' || this.match.state === 'finish'; f.gone = true; this.match.banner('P' + (slot + 1) + ' LEFT', [255, 84, 56], 3, 1.2, 0.4);
      if (over) { if (this.match.state === 'over') this.match.guestGone(slot); return; }
      f.goneStocks = f.stocks; f.stocks = 0; if (!f.dead) f.die(); if (!this.fighters.some((o) => o.stocks > 0)) this.match.hordeOver(f);
      return;
    }
    this.slotBrains[slot] = new BotBrain(0.5); this.match.banner('P' + (slot + 1) + ' LEFT', [255, 84, 56], 3, 1.2, 0.4);
    if (this.match.state === 'over') this.match.guestGone && this.match.guestGone(slot);
  }

  /** online Horde host: a player who left is back in his seat: he drops in again with the stocks he had */
  hordeBack(slot) {
    const f = this.fighters[slot]; if (!f || !f.gone || this.match.state === 'finish') return false;
    f.gone = false; f.stocks = f.goneStocks; f.respawnT = f.stocks > 0 ? 0.4 : 0; return true;
  }

  /** online guest: send what the player is doing, show what the host sent */
  updateGuest(rdt, dt) {
    const n = this.netSession, pads = [this.touch, this.keyboard];
    let x = 0, y = 0, j = false, h = false, g = false;
    for (const c of pads) { if (Math.abs(c.moveX) > Math.abs(x)) x = c.moveX; if (Math.abs(c.moveY || 0) > Math.abs(y)) y = c.moveY; j = j || c.jumpHeld; h = h || c.hitHeld; g = g || c.guardHeld; }
    const over = this.match.state === 'over';
    let jp = false, hp = false, gp = false, sp = false;
    for (const c of pads) { jp = c.jumpPressed || jp; hp = c.hitPressed || hp; gp = c.guardPressed || gp; sp = c.specialPressed || sp; }      // (every pad is read: reading uses a press up)
    if (jp) this.jpN++; if (hp) this.hpN++; if (sp) this.spN++;
    this.match.pressed = over && (hp || jp); this.match.lobbyKey = over && gp;
    n.sendInput(rdt, { x: Math.round(x * 100) / 100, y, j, h, g, jp: this.jpN, hp: this.hpN, sp: this.spN, sh: pads.some((c) => c.specialHeld) });
    for (const b of this.bombs) b.view(dt);
    for (const p of this.patches) p.update(dt);
    this.patches = this.patches.filter((p) => { if (p.dead) p.destroy(); return !p.dead; });
    n.applyLatest(this);
    for (const f of this.fighters) f.step([], dt);
    this.twinStep(dt); this.showCombos(); this.qolTick(rdt);
    this.match.update(rdt);
  }
  /** online: show whether the match runs phone to phone (DIRECT) or through the server (RELAY) */
  updateNetTag() {
    const base = this.netSession.client.direct ? 'DIRECT' : 'RELAY', ms = this.ping >= 0 ? Math.round(this.ping / 10) * 10 : -1, d = ms >= 0 ? `${base} ${ms}MS` : base;
    if (d !== this.tagShown) { this.tagShown = d; this.netTag.setTexture(pixelText(this, d, ms > 200 ? [255, 90, 70] : base === 'DIRECT' ? [120, 255, 140] : [255, 200, 90], 2, 1)); }
  }
  /** a host event arrived (sound, spark, banner...) */
  netEvent(e) { this.netSession.playEvent(this, e); }
  netRestart() { this.match.leave(); this.setSlow(1); this.scene.restart(); }
  netToLobby() { this.match.restarting = true; this.match.leave(); this.setSlow(1); this.netSession.end(); this.scene.start('LobbyScene'); }
  /** the other player left or the connection dropped */
  onNetLeft() {
    if (this.leaving) return; this.leaving = true;
    const m = this.match; m.banner(this.isHorde ? 'HOST LEFT' : 'OPPONENT LEFT', [255, 84, 56], 3, 1.6, 0.4);
    this.time.delayedCall(1800, () => { this.setSlow(1); m.restarting = true; m.leave(); this.netSession.end(); this.scene.start('LobbyScene'); });
  }

  /** freeze the fight for `sec` real seconds (a hit's weight) */
  hitStop(sec) { if (this.farAway()) return; this.freezeT = Math.max(this.freezeT, sec); }

  /** slow motion for the whole game (1 = normal) */
  setSlow(f) { this.slow = f; this.sfx.slow = f; this.physics.world.timeScale = 1 / f; this.tweens.timeScale = f; this.time.timeScale = f; }

  /** the brute's ground smash (or his body slam landing): dust along the floor on both sides and a shake. Made of the calls that are already sent to the online guest */
  slamFx(f) {
    const x = Math.round(f.x), y = Math.round(f.body.bottom);
    this.cameras.main.shake(210, 0.009);
    for (const s of [-1, 1]) this.spark(x + s * 22, y - 2, [[214, 196, 164], [160, 140, 112], [255, 255, 255]], 6);
    this.sfx.play('land', { x, vol: 1.4 });
  }

  /** att's strike against vic */
  resolve(att, vic) {
    const hb = att.hitbox();
    if (!hb || vic.dead || vic.lastHitBy[att.uid] === att.moveId) return;
    const b = vic.body;
    if (hb.x > b.right || hb.x + hb.w < b.left || hb.y > b.bottom || hb.y + hb.h < b.top) return;
    const m = att.move, dir = att.facing, mul = att.combo.damageMul, counter = att.counterT > 0 && !m.grab && !m.special, saved = att.absorb > 0 && !m.grab ? att.absorb : 0, dmg = m.dmg * mul * att.stat.power * (counter ? 1.5 : 1) + saved;
    const res = vic.receive({ id: att.moveId, dmg, dir, knock: saved ? { angle: m.knock.angle, mul: m.knock.mul * (1 + saved / 40) } : m.knock, reaction: m.reaction, src: att, melee: true, grab: !!m.grab });
    if (res === 'none') return;
    if (res === 'parried') { vic.lastHitBy[att.uid] = att.moveId; this.parryFx(att, vic, dir, Math.round(dir > 0 ? b.left : b.right), Math.round(hb.y + hb.h / 2)); return; }
    vic.lastHitBy[att.uid] = att.moveId;
    const px = Math.round(dir > 0 ? b.left : b.right), py = Math.round(hb.y + hb.h / 2);
    if (res === 'hit' && m.grab) { vic.setPosition(Math.round(att.x + dir * 8), Math.round(att.y - 18)); this.sfx.play('land', { x: px, vol: 1.2 }); this.cameras.main.shake(180, 0.008); this.popText(att.x, att.y - 34, 'GRAB!', [190, 120, 255]); }      // GRAPPLER: lifted over his head, then thrown behind him
    if (res === 'hit' && saved) { att.absorb = 0; this.popText(att.x, att.y - 34, 'RELEASE!', [255, 140, 220]); this.vfx('ring', px, py, dir, 30, 1); this.spark(px, py, [[255, 140, 220], [255, 255, 255]], 10); }      // ABSORB
    if (res === 'hit' && att.character.moveset === 'ink') this.inkSpot(att, vic.x, vic.body.bottom);
    if (res === 'hit' && counter) { att.counterT = 0; this.popText(att.x, att.y - 34, 'COUNTER!', [255, 110, 90]); }      // BOXER
    if (res === 'hit') {
      if (this.wild) this.wild.hit(att, vic, px, py, dir, dmg);
      att.combo.landed(); att.stats.hits++; att.stats.dealt += dmg; att.stats.maxCombo = Math.max(att.stats.maxCombo, att.combo.count);
      const big = m.fx === 'big' || att.combo.count >= 4;
      this.fx(big ? 'big' : m.fx, px, py, dir);
      if (m.dive) { att.setVelocityY(-230 * UNITS); att.endActive(); }        // the dive kick bounces you back up off the hit
      this.spark(px, py, [[255, 226, 96], [255, 150, 50]], 3 + Math.min(4, att.combo.count));
      // game feel: the harder the hit (finisher, long combo, a damaged victim) the longer the freeze and the bigger the shake
      const heavy = Math.min(1, att.combo.count / 6 + vic.percent / 220 + (m.fx === 'big' ? 0.35 : 0) + (m.shake ? 0.3 : 0));
      this.hitStop(0.035 + 0.075 * heavy);
      vic.flash = Math.max(vic.flash, 0.05 + 0.07 * heavy);
      this.cameras.main.shake(80 + 90 * heavy, 0.0018 + 0.0065 * heavy);
      this.sfx.hit(m, { x: px, heavy, combo: att.combo.count });
      if (!this.guest && this.time.now > (this.impactCd || 0)) {      // sent flying: an impact frame, its style by how hard the hit is (not every hit)
        const pc = vic.percent, mul = m.knock.mul;
        const kind = pc >= 200 || (m.fx === 'big' && pc >= 150 && mul >= 1.1) ? 'mega'                                   // a monster launch
          : m.crit && pc >= 40 ? 'crit'                                                                                    // a crit (diamond sword plunge...): the inverted white frame
          : (pc >= 110 && mul >= 1.1) || pc >= 160 || (m.fx === 'big' && att.combo.count >= 5 && pc >= 70) ? 'heavy' : null;   // a normal launch
        if (kind) { this.impactCd = this.time.now + (kind === 'crit' ? 900 : 1800); this.impactFrame(px, py, dir, kind, this.impactWho(att, vic)); }
      }
      const fin = att.isFinisherMove(m);
      if (fin || (att.isHeavyMove(m) && heavy > 0.4)) this.critBurst(px, py, dir, fin);
      if (att.traits && att.traits.arcStyle === 'inferno') this.vfx('firehit', px, py, dir, fin ? 1.7 : 0.8 + 0.7 * Math.min(1, heavy), (att.traits.arcColor && att.traits.arcColor !== 'auto') || att.wings ? att.fxColor() : 99);      // INFERNO: the slash bursts into fire where it lands
      if (m.crit) this.spark(px, py, [[255, 226, 96], [255, 255, 255], [63, 209, 198]], 12);
      if (heavy > 0.55) { this.match.flash(0.16 + 0.12 * heavy, 0.1); this.spark(px, py, [[255, 255, 255], [255, 226, 96]], 6); }
    } else {
      att.combo.blocked();
      this.hitStop(0.03);
      this.cameras.main.shake(60, 0.0018);
      this.fx('block', px, py, dir);
      this.sfx.play('block', { x: px });
    }
  }

  /**
   * A PERFECT PARRY (host): vic tapped guard just before att's strike. No damage; att is thrown back by a huge counter and vic swings an uppercut. Shown with the inverted impact frame and a PARRY! pop.
   * (the counter is applied by hand; vic's own swing is marked as already landed on att so it cannot hit twice)
   */
  parryFx(att, vic, dir, px, py) {
    att.guarding = false; att.move = null; att.invuln = 0; att.hitBuf = 0;
    att.receive({ id: -1, dmg: 15, dir: -dir, knock: { angle: 0.62, mul: 2.4 }, reaction: 'back', src: vic });
    att.stun = Math.max(att.stun, 0.55); vic.stats.hits++; vic.stats.dealt += 15;
    const mv = vic.set.upkick;
    if (mv) { vic.move = mv; vic.moveT = 0; vic.moveSpeed = 1.5; vic.moveId++; vic.hitBuf = 0; vic.lunged = true; vic.guarding = false; att.lastHitBy[vic.uid] = vic.moveId; }
    vic.parryOpen = 0; vic.invuln = Math.max(vic.invuln, 0.5); vic.flash = 0.18;
    this.fx('big', px, py, dir); this.spark(px, py, [[255, 255, 255], [90, 240, 255], [255, 226, 96]], 14);
    this.hitStop(0.2); this.cameras.main.shake(230, 0.012); this.sfx.play('block', { x: px, vol: 1.3 }); this.sfx.hit(mv || att.move || MOVES.cross, { x: px, heavy: 1, combo: 0 });
    this.match.flash(0.5, 0.16, 0xcff6ff);
    this.sfx.play('parryChime', { x: px, vol: 1.2 });
    this.vfx('ring', px, py, dir, 44, 2); this.vfx('ring', px, py, dir, 26, 0);
    att.stun = Math.max(att.stun, 0.8); att.flash = 0.2; att.dazeT = att.stun;
    this.afx.play('parry_ring', px, py, { depth: 48 });
    this.match.slow(0.3, 0.34);                                         // a brief slow-mo pop on the reward
    this.parryPop(vic.x, vic.y - 30);
    this.impactCd = this.time.now + 1200; this.impactFrame(px, py, dir, 'crit', this.impactWho(vic, att));
  }
  /** THORNS (host): the attacker hit a thorns shield. He takes 5%, is shoved away and loses his swing */
  thornsFx(vic, att, dir) {
    att.percent += 5; att.stats.taken = (att.stats.taken || 0) + 5; vic.stats.dealt += 5; att.flash = 0.1; att.move = null; att.hitBuf = 0; att.stun = Math.max(att.stun, 0.22);
    att.setVelocityX(-dir * 140 * UNITS); const x = Math.round(att.x), y = Math.round(att.y - 4);
    this.spark(x, y, [[107, 227, 107], [255, 255, 255], [60, 160, 70]], 9); this.sfx.play('hitSmall', { x, rate: 1.3 }); this.cameras.main.shake(90, 0.004);
  }
  /** the PARRY! text that pops up and fades (separate from parryFx so guests can draw it from a host event) */
  /** DAZE STARS over the head of a fighter left stunned by a parry (f.dazeT) for as long as the stun lasts */
  dazeTick(dt) {
    for (const f of this.fighters) {
      if (!(f.dazeT > 0)) continue; f.dazeT -= dt;
      if (f.dead || f.stun <= 0 || f.dazeT <= 0) { f.dazeT = 0; continue; }
      const b = f.body; this.afx.hold(f, 'daze_stars', f.x, (b ? b.top : f.y - 40) - 10, { depth: 55 });
    }
  }
  parryPop(x, y) { this.popText(x, y, 'PARRY!', [120, 240, 255]); }
  /** CRAYON's drawing comes alive (src/wild/wax.js) */
  doodle(i, m, x, y, dir, p) { const f = this.bodies[i]; if (f && f.wax) f.wax.add(m, x, y, dir, p); }
  /** a word that pops up over a fighter and fades (PARRY!, COUNTER!, GRAB!) */
  popText(x, y, str, col) {
    const t = this.add.image(Math.round(x), Math.round(y), pixelText(this, str, col, 2, 2)).setDepth(90).setScale(0.6);
    this.tweens.add({ targets: t, scale: 1.2, duration: 120, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: t.y - 16, alpha: 0, delay: 380, duration: 340, onComplete: () => t.destroy() });
  }

  /** INK landed a hit: some of him stays on the floor there (4 spots at most) */
  inkSpot(f, x, y) {
    if (x < 10 || x > this.arena.w - 10) return; const g = this.floorAt(x, y - 4); if (g == null || g > y + 120) return; const mine = this.bombs.filter((b) => b.kind === 'paint' && b.mode === 'ink' && b.owner === f && !b.dead);
    const near = mine.find((b) => Math.abs(b.x - x) < 26 && Math.abs(b.y - g) < 4); if (near) { near.t = Math.min(near.t, 0.2); return; } if (mine.length >= 4) mine[0].dead = true;
    this.addPaint({ owner: f, oi: this.fighters.indexOf(f), mode: 'ink', x, y: g, item: f.item }); this.spark(Math.round(x), Math.round(g - 3), [[18, 14, 36], [60, 48, 102], [140, 132, 208]], 5);
  }
  addPaint(o) { const b = new Paint(this, { id: ++this.bombId, ...o }); this.bombs.push(b); return b; }
  addHook(o) { const b = new FishHook(this, { id: ++this.bombId, ...o }); this.bombs.push(b); return b; }
  /** the fishing hook catches somebody. Returns 'hit' / 'blocked' / 'none' */
  hookHit(b, f, { dmg, dir, angle, mul, trip = false }) {
    const o = b.owner, res = f.receive({ src: o, id: ++this.bombId + 8000, dmg, dir, knock: { angle, mul }, reaction: trip ? 'swept' : 'fold' }), x = Math.round(f.x), y = Math.round(trip ? f.body.bottom - 6 : f.y - 4);
    if (res === 'hit') { if (o) { o.stats.hits++; o.stats.dealt += dmg; } this.spark(x, y, [[255, 255, 255], [224, 60, 60], [188, 202, 223]], 6); this.fx('small', x, y, dir); this.hitStop(0.04); this.sfx.play('hitSmall', { x, rate: 1.2 }); }
    else if (res === 'blocked') { this.fx('block', x, y, dir); this.sfx.play('block', { x }); }
    return res;
  }
  /** somebody ran over wet paint */
  paintSlip(b, f) {
    const dir = Math.sign(f.body.velocity.x) || 1, res = f.receive({ src: b.owner, id: ++this.bombId + 9000, dmg: 3, dir, knock: { angle: 0.9, mul: 0.45 }, reaction: 'swept' }); if (res !== 'hit') return;
    if (b.owner) { b.owner.stats.hits++; b.owner.stats.dealt += 3; } this.popText(f.x, f.y - 30, 'SLIP!', [255, 236, 40]); this.sfx.play('whoosh', { x: f.x, rate: 1.7 }); this.spark(Math.round(f.x), Math.round(f.body.bottom - 2), [[255, 134, 196], [255, 255, 255]], 6);
  }

  // ---- the item: the bomb ----
  /** a fighter's special reaches its moment (host only): throw the bomb, set it as a mine, or blast off the ground */
  useSpecial(f, kind, aim, moveX) {
    const U = UNITS, dir = f.facing, top = f.body.top;
    if (this.skyforge) this.skyforge.used(f, kind);      // (the echo cannon listens)
    if (kind === 'throw') {
      const [vx, vy] = aim < 0 ? [110, -330] : aim > 0 ? [170, -40] : [230, -175];       // up lobs it high, down pitches it at the floor, neutral is a flat-ish throw
      this.addBomb({ owner: f, x: f.x + dir * 12, y: top + 20, vx: dir * vx * U + f.body.velocity.x * 0.4, vy: vy * U, kind: 'throw', fuse: 1.9, facing: dir, item: f.item });
      this.sfx.play('whoosh', { x: f.x, rate: 0.8 });
    } else if (kind === 'drop') {
      this.addBomb({ owner: f, x: f.x + dir * 6, y: f.body.bottom - 5, vx: 0, vy: 0, kind: 'mine', fuse: 4, facing: dir, item: f.item });
      this.sfx.play('bombSet', { x: f.x });
    } else if (kind === 'blast') {                                        // blast jump: a small blast at the feet throws him up (and a little sideways)
      f.setVelocity(f.body.velocity.x * 0.5 + Math.sign(moveX || 0) * 70 * U, -JUMP_BLAST * U); f.blastUsed = true;
      this.sfx.play('blastJump', { x: f.x });
      this.explode({ x: Math.round(f.x), y: Math.round(f.body.bottom), owner: f, kind: 'blastS', dmg: 10, radius: 24 });
    } else if (kind === 'bthrow' || kind === 'bup' || kind === 'bdown') {
      const up = kind === 'bup' || aim < 0, down = kind === 'bdown';
      if (kind === 'bup') { f.setVelocityY(-330 * U); f.blastUsed = true; }               // thrown up: it also lifts the thrower a little
      const [vx, vy] = up ? [dir * 150, -520] : down ? [dir * 560, 0] : [dir * 560, -40];
      this.addBoomerang({ owner: f, x: f.x + dir * 12, y: down ? f.body.bottom - 7 : top + (kind === 'bup' ? 6 : 20), vx, vy, lift: up ? 60 : 130, skim: down, facing: dir, item: f.item });
      f.specialCd = 99;                                                                   // not ready again until it is caught (Boomerang.end)
      this.sfx.play('whoosh', { x: f.x, rate: 0.7 });
    } else if (kind === 'mthrow') {
      const [vx, vy] = aim < 0 ? [110, -330] : aim > 0 ? [170, -40] : [240, -170];
      this.addBottle({ owner: f, x: f.x + dir * 12, y: top + 20, vx: dir * vx * U + f.body.velocity.x * 0.4, vy: vy * U, facing: dir, item: f.item });
      this.sfx.play('whoosh', { x: f.x, rate: 0.75 });
    } else if (kind === 'msmash') {                                       // smashed down in front of his feet: a burst and a patch of fire there
      this.shatter({ x: Math.round(f.x + dir * 12), y: Math.round(f.body.bottom - 4), owner: f, target: null });
    } else if (kind === 'mjump') {                                        // fire jump: smashed under his feet, the flames throw him up (as high as the bomb's blast jump)
      const grounded = f.body.blocked.down || f.body.touching.down;
      f.setVelocity(f.body.velocity.x * 0.5 + Math.sign(moveX || 0) * 70 * U, -JUMP_BLAST * U); f.blastUsed = true;
      this.shatter({ x: Math.round(f.x), y: Math.round(f.body.bottom - 4), owner: f, target: null, patch: grounded });
    } else if (kind === 'ythrow' || kind === 'yup' || kind === 'ydown') {            // the yo-yo (src/items/YoYo.js): it stays tied to him and is back in his hand when it ends
      const mode = kind === 'yup' ? 'up' : kind === 'ydown' ? 'down' : 'throw';
      if (mode === 'up') { f.setVelocityY(Math.min(f.body.velocity.y, -150 * U)); if (!(f.body.blocked.down || f.body.touching.down)) f.blastUsed = true; }      // the swing lifts him a little
      const hp = f.handPos();      // the string starts in his hand, from the very first frame
      this.addYoYo({ owner: f, oi: this.fighters.indexOf(f), mode, x: mode === 'down' ? f.x + dir * 12 : hp[0] + dir * 6, y: mode === 'down' ? f.body.bottom - 6 : hp[1], facing: dir, item: f.item });
      f.specialCd = 99;                                                                   // not ready again until it is back (YoYo.end)
      this.sfx.play('whoosh', { x: f.x, rate: mode === 'up' ? 1.1 : 0.9 });
    } else if (kind === 'smelee') {                                       // the diamond sword: the blade hurts through the move's hitbox; here only the sound
      this.sfx.play('whoosh', { x: f.x, rate: 1.5, vol: 0.9 });
      const px = Math.round(f.x), py = Math.round(f.y);                // the slash: the manga arc sprite, three times along the swing (high -> low)
      this.fx('slash', px + dir * 22, py - 30, dir, -40); this.time.delayedCall(60, () => this.fx('slash', px + dir * 34 + f.x - px, py - 16, dir, 10)); this.time.delayedCall(120, () => this.fx('slash', px + dir * 30 + f.x - px, py - 2, dir, 55));
    } else if (kind === 'slift' || kind === 'dlift') {                  // thrust / carousel lift: he rises with it
      if (kind === 'slift') this.fx('slash', Math.round(f.x + dir * 6), Math.round(f.y - 34), dir, -85);
      f.setVelocityY(Math.min(f.body.velocity.y, -(kind === 'slift' ? 190 : 340) * U)); if (!(f.body.blocked.down || f.body.touching.down)) f.blastUsed = true;
      this.sfx.play(kind === 'slift' ? 'whoosh' : 'blastJump', { x: f.x, rate: kind === 'slift' ? 1.3 : 0.9 });
    } else if (kind === 'sjump') {                                        // the plunge: a hop first, then down on the blade
      f.setVelocityY(-250 * U); f.setVelocityX(f.body.velocity.x * 0.3 + dir * 40 * U); this.sfx.play('jump', { x: f.x, vol: 0.9 });
    } else if (kind === 'dslam' || kind === 'dtrap') {                  // the revolving door (src/items/RevDoor.js): it is its own thing in the world
      const slam = kind === 'dslam';
      this.addDoor({ owner: f, oi: this.fighters.indexOf(f), mode: slam ? 'slam' : 'trap', x: f.x + dir * (slam ? 26 : 40), y: f.body.bottom, facing: dir, item: f.item });
      f.specialCd = 99; this.sfx.play(slam ? 'whoosh' : 'land', { x: f.x, rate: slam ? 0.7 : 1.1, vol: 0.8 });
    } else if (kind === 'hthrow' || kind === 'hup' || kind === 'hdown') {            // the fishing rod (src/items/FishHook.js)
      const mode = kind === 'hup' ? 'up' : kind === 'hdown' ? 'down' : 'throw', h = f.handPos(); if (mode === 'up') f.blastUsed = true;
      this.addHook({ owner: f, oi: this.fighters.indexOf(f), mode, x: h[0] + dir * 14, y: mode === 'down' ? f.body.bottom - 3 : h[1] - 6, facing: dir, item: f.item }); f.specialCd = 99; this.sfx.play('whoosh', { x: f.x, rate: 1.3 });
    } else if (kind === 'pwall' || kind === 'pplat' || kind === 'pfloor') {          // the paintbrush (src/items/Paint.js). The stroke itself hits through the move's hitbox
      const oi = this.fighters.indexOf(f), W = this.arena.w; this.sfx.play('splash', { x: f.x, rate: kind === 'pplat' ? 1.2 : 1 });
      if (kind === 'pplat') { f.blastUsed = true; f.setVelocityY(Math.min(f.body.velocity.y, -340 * U)); this.addPaint({ owner: f, oi, mode: 'plat', x: Math.max(30, Math.min(W - 30, f.x + dir * 6)), y: Math.min(f.body.bottom + 3, (this.floorAt(f.x, f.body.bottom - 2) ?? 1e9) - 34), facing: dir, item: f.item }); }
      else { const x = f.x + dir * (kind === 'pwall' ? 34 : 56), y = this.floorAt(x, f.body.bottom - 8); if (y != null && y < f.body.bottom + (kind === 'pwall' ? 70 : 16) && x > 8 && x < W - 8) this.addPaint({ owner: f, oi, mode: kind === 'pwall' ? 'wall' : 'floor', x, y, facing: dir, item: f.item }); }
      this.spark(Math.round(f.x + dir * 26), Math.round(f.y), [[255, 134, 196], [84, 200, 232], [255, 223, 77]], 9);
    } else if (kind === 'tthrow' || kind === 'tup' || kind === 'tdown') useToy(this, f, kind, aim, moveX);      // (src/wild/toys.js)
    else if (kind === 'wspray') {                                      // the water gun: a stream that runs while the button is held (WaterStream.end sets the wait)
      this.addStream({ owner: f, oi: this.fighters.indexOf(f), facing: dir, item: f.item });
      f.specialCd = 99;
      this.sfx.play('whoosh', { x: f.x, rate: 1.6, vol: 0.5 });
    } else if (kind === 'wboost') {                                      // hydro boost: water blasted down under his feet throws him up, higher than the blast jump
      f.setVelocity(f.body.velocity.x * 0.5 + Math.sign(moveX || 0) * 90 * U, -JUMP_BLAST * 1.2 * U); f.blastUsed = true;
      this.sfx.play('blastJump', { x: f.x, rate: 1.25 });
      this.splashFx(Math.round(f.x), Math.round(f.body.bottom), 18);
      for (const v of this.targets) {                                                      // whoever is right under the jet gets pushed down and out
        if (v === f || v.dead || Math.abs(v.x - f.x) > 22 || v.body.top < f.body.bottom - 6 || v.body.top > f.body.bottom + 40) continue;
        this.waterBurst(f, v, { dmg: 5, angle: -0.5, mul: 0.6, dir: Math.sign(v.x - f.x) || f.facing });
      }
    } else if (kind === 'wsplash') {                                     // flood splash: a wide wave along the floor round his feet pushes everyone near away
      this.sfx.play('bombSet', { x: f.x, rate: 1.4 });
      this.splashFx(Math.round(f.x), Math.round(f.body.bottom), 70);
      for (const v of this.targets) {
        if (v === f || v.dead || Math.abs(v.x - f.x) > 74 || Math.abs(v.body.bottom - f.body.bottom) > 30) continue;
        this.waterBurst(f, v, { dmg: 6, angle: 0.75, mul: 1.0, dir: Math.sign(v.x - f.x) || f.facing });
      }
    }
  }
  addToy(o) { const b = new Toy(this, { id: ++this.bombId, ...o }); this.bombs.push(b); return b; }
  addYoYo(o) { const b = new YoYo(this, { id: ++this.bombId, ...o }); this.bombs.push(b); return b; }
  addDoor(o) { const b = new RevDoor(this, { id: ++this.bombId, ...o }); this.bombs.push(b); return b; }
  /** the revolving door touches a fighter. hit = { dmg, angle, mul, dir, big } */
  doorHit(b, f, { dmg, angle, mul, dir, big = false }) {
    const o = b.owner, res = f.receive({ src: o, id: ++this.bombId + 7000, dmg, dir, knock: { angle, mul }, reaction: big ? 'snap' : 'back' });
    const px = Math.round(f.x), py = Math.round(f.y - 4);
    if (res === 'hit') { if (o) { o.stats.hits++; o.stats.dealt += dmg; } this.spark(px, py, [[255, 255, 255], [159, 233, 242], [246, 220, 138]], big ? 8 : 4); this.fx(big ? 'big' : 'small', px, py, dir); this.hitStop(big ? 0.07 : 0.03); this.sfx.play('block', { x: px, rate: 0.8 }); }
    else if (res === 'blocked') { this.fx('block', px, py, dir); this.sfx.play('block', { x: px }); }
  }
  addStream(o) { const b = new WaterStream(this, { id: ++this.bombId, ...o }); this.bombs.push(b); return b; }
  /** the yo-yo touches a fighter. hit = { dmg, angle, mul, small } */
  yoHit(b, f, { dmg, angle, mul, small = false }) {
    const o = b.owner, dir = Math.sign(f.x - b.x) || (o ? o.facing : 1);
    const res = f.receive({ src: o, id: ++this.bombId + 5000, dmg, dir: b.mode === 'up' ? (o ? o.facing : dir) : dir, knock: { angle, mul }, reaction: 'snap' });
    if (res === 'hit') { if (o) { o.stats.hits++; o.stats.dealt += dmg; } this.spark(Math.round(b.x), Math.round(b.y), [[255, 226, 96], [215, 88, 73]], small ? 3 : 6); this.fx('small', Math.round(b.x), Math.round(b.y), dir); this.hitStop(small ? 0.02 : 0.05); this.sfx.play('hitSmall', { x: b.x }); }
    else if (res === 'blocked') { this.fx('block', Math.round(b.x), Math.round(b.y), dir); this.sfx.play('block', { x: b.x }); }
  }
  /** a tick of the water stream on a fighter: tiny damage, a hard steady shove */
  waterHit(b, f, dir) { this.waterBurst(b.owner, f, { dmg: 0.45, angle: 0.08, mul: 0.6, dir, quiet: true }); }
  waterBurst(o, f, { dmg, angle, mul, dir, quiet = false }) {
    const res = f.receive({ src: o, id: ++this.bombId + 6000, dmg, dir, knock: { angle, mul }, reaction: 'snap' });
    if (res === 'hit') { if (o) { o.stats.hits++; o.stats.dealt += dmg; } this.spark(Math.round(f.x), Math.round(f.y - 4), [[255, 255, 255], [143, 216, 255], [61, 154, 208]], quiet ? 3 : 6); if (!quiet) { this.fx('small', Math.round(f.x), Math.round(f.y - 4), dir); this.hitStop(0.04); this.sfx.play('hitSmall', { x: f.x }); } }
    else if (res === 'blocked') this.sfx.play('block', { x: f.x });
  }
  /** a burst of water drops at the floor, `w` wide (made of sparks only, so the online guest sees it too) */
  splashFx(x, y, w) {
    const cols = [[255, 255, 255], [143, 216, 255], [61, 154, 208]];
    for (let i = -2; i <= 2; i++) this.spark(x + (i * w) / 3, y - 2, cols, 5);
  }
  addBoomerang(o) { const b = new Boomerang(this, { id: ++this.bombId, ...o }); this.bombs.push(b); return b; }
  /** the boomerang touches a fighter (once on the way out, once on the way back) */
  boomHit(b, f, pass) {
    const o = b.owner, dir = Math.sign(b.vx) || Math.sign(f.x - b.x) || (o ? o.facing : 1), dmg = pass === 0 ? 9 : 6;
    const res = f.receive({ src: o, id: ++this.bombId + 4000, dmg, dir, knock: { angle: pass === 0 ? 0.6 : 0.9, mul: 0.8 }, reaction: 'snap' });
    if (res === 'hit') { if (o) { o.stats.hits++; o.stats.dealt += dmg; } this.spark(Math.round(b.x), Math.round(b.y), [[255, 226, 96], [226, 166, 96]], 5); this.fx('small', Math.round(b.x), Math.round(b.y), dir); this.hitStop(0.04); this.sfx.play('hitSmall', { x: b.x }); }
    else if (res === 'blocked') { this.fx('block', Math.round(b.x), Math.round(b.y), dir); this.sfx.play('block', { x: b.x }); }
  }
  addBottle(o) { const b = new Bottle(this, { id: ++this.bombId, ...o }); this.bombs.push(b); return b; }

  /** the bottle breaks (host): the glass and the fire burst, direct damage to whoever it hit, and a patch of fire on the floor under the break */
  shatter({ x, y, owner = null, target = null, patch = true }) {
    this.shatterFx(x, y);
    if (target && !target.dead) {
      const dir = target.x === x ? target.facing * -1 : Math.sign(target.x - x) || (owner ? owner.facing : 1);
      const res = target.receive({ src: owner, id: ++this.bombId + 2000, dmg: 7, dir, knock: { angle: 0.9, mul: 0.85 }, reaction: 'snap' });
      if (res === 'hit') { if (owner) { owner.stats.hits++; owner.stats.dealt += 7; } this.spark(target.x, target.y - 8, [[255, 226, 96], [230, 104, 30]], 6); this.hitStop(0.06); this.cameras.main.shake(100, 0.004); }
      else if (res === 'blocked') this.fx('block', Math.round(target.x - dir * 4), Math.round(target.y - 6), dir);
    }
    if (patch) this.addPatch(owner, x, y);
  }
  /** the look and sound of the bottle breaking only (the guest replays this from a host event) */
  shatterFx(x, y) {
    const F = MOLOTOV_FX.fire, Gl = MOLOTOV_FX.glass, gy = this.groundAt(x, y - 2);
    const fire = this.add.sprite(Math.round(x), Math.min(gy, Math.round(y) + 22), 'fx_burst', 0).setOrigin(F.anchor[0] / F.frameW, F.anchor[1] / F.frameH).setDepth(68);
    fire.play('fx_burst_play'); fire.once('animationcomplete', () => fire.destroy());
    const gl = this.add.sprite(Math.round(x), Math.round(y), 'fx_glass', 0).setOrigin(Gl.anchor[0] / Gl.frameW, Gl.anchor[1] / Gl.frameH).setDepth(69);
    gl.play('fx_glass_play'); gl.once('animationcomplete', () => gl.destroy());
    this.sfx.play('glassBreak', { x });
  }
  addPatch(owner, x, y = this.arena.gy) {
    const gy = this.groundAt(x, y - 6); if (gy > y + 40) return null; x = Math.max(8, Math.min(this.arena.w - 8, x));
    const p = new FirePatch(this, { id: ++this.bombId, owner, x, y: gy }); this.patches.push(p);
    if (this.patches.length > 4) this.patches.shift().destroy();          // never more than 4 burning at once
    return p;
  }
  /** a fire patch's tick on a fighter standing in it: a little damage and a small hop */
  burn(f, patch) {
    const dir = Math.sign(f.x - patch.x) || f.facing * -1;
    const res = f.receive({ src: patch.owner, id: ++this.bombId + 3000, dmg: 3, dir, knock: { angle: 1.25, mul: 0.45 }, reaction: 'snap' });
    if (res === 'hit') { if (patch.owner) { patch.owner.stats.dealt += 3; } this.spark(f.x, f.y + 4, [[255, 216, 0], [210, 81, 15]], 4); this.sfx.play('fireCrackle', { x: f.x }); }
  }

  /** online guest: show the patches the host sent: [[id, x], ...] */
  syncPatches(list) {
    const seen = new Set();
    for (const [id, x] of list) { seen.add(id); if (!this.patches.find((p) => p.id === id)) this.patches.push(new FirePatch(this, { id, x, sim: false })); }
    this.patches = this.patches.filter((p) => { if (!seen.has(p.id)) { p.destroy(); return false; } return true; });
  }

  addBomb(o) { const b = new Bomb(this, { id: ++this.bombId, ...o }); this.bombs.push(b); return b; }

  /** an explosion (host): 'blast' = round, hits everything near it away from the middle; 'pillar' = a column of fire (the bomb went off on the ground) that launches straight up.
   *  The owner is not hurt by it. Everyone hit is handled like a punch: damage, knockback by percent, hit-stop, shake. */
  explode({ x, y, owner = null, kind = 'blast', dmg = null, radius = null }) {
    const pillar = kind === 'pillar', R = radius ?? 32, D = dmg ?? (pillar ? 13 : 11);      // ('blastS' = the small blast of the blast jump)
    this.boom(x, y, kind);
    let hurt = 0;
    for (const v of this.targets) {
      if (v === owner || v.dead) continue;
      const b = v.body;
      let hit, dir, knock, reaction;
      if (pillar) {
        hit = Math.abs(v.x - x) < 17 + (b.right - b.left) / 2 && b.bottom > y - 58 && b.top < y + 4;
        dir = v.x === x ? v.facing * -1 : Math.sign(v.x - x); knock = { angle: 1.2, mul: 1.25 }; reaction = 'up';
      } else {
        const nx = Math.max(b.left, Math.min(x, b.right)), ny = Math.max(b.top, Math.min(y, b.bottom));
        hit = Math.hypot(nx - x, ny - y) < R;
        dir = v.x === x ? v.facing * -1 : Math.sign(v.x - x);
        const a = Math.atan2(-(v.y - y), Math.abs(v.x - x) + 6);               // away from the middle: above it is up, beside it is out (kept in a range that always carries them)
        knock = { angle: Math.max(0.3, Math.min(1.25, a)), mul: 1.15 }; reaction = 'snap';
      }
      if (!hit) continue;
      const res = v.receive({ src: owner, id: ++this.bombId + 1000, dmg: D, dir, knock, reaction });
      if (res === 'none') continue;
      if (res === 'hit') { hurt++; if (owner) { owner.stats.hits++; owner.stats.dealt += D; } this.spark(v.x, v.y - 8, [[255, 226, 96], [230, 104, 30]], 6); this.fx('big', Math.round(v.x), Math.round(v.y - 6), dir); }
      else this.fx('block', Math.round(v.x - dir * 4), Math.round(v.y - 6), dir);
    }
    if (this.skyforge) this.skyforge.works.blast(x, y, R, D, owner);
    if (this.wildWorld) this.wildWorld.blast(x, y, R); if (this.wild) this.wild.alive.scare(x, y, 170);
    if (hurt) this.hitStop(0.09);
    if (!dmg) { this.cameras.main.shake(190, hurt ? 0.01 : 0.005); if (hurt) this.match.flash(0.22, 0.1); }
  }

  /** the look and sound of an explosion only (the guest replays these from host events) */
  boom(x, y, kind = 'blast') {
    this.fxAt = { x, t: this.time.now };
    const k = EXPLOSIONS[kind] ? kind : 'blast', e = EXPLOSIONS[k], small = k === 'blastS';
    // whole pixels at the sheet's own size (never scaled). A round blast is kept above the floor line: it is drawn no lower than the ground, so it never burns inside it.
    let py = Math.round(y); if (k !== 'pillar') py = Math.min(py, this.groundAt(x, y - 4) - (e.frameH - e.anchor[1]));
    const s = this.add.sprite(Math.round(x), py, 'boom_' + k, 0).setOrigin(e.anchor[0] / e.frameW, e.anchor[1] / e.frameH).setDepth(68);
    s.play('boom_' + k); s.once('animationcomplete', () => s.destroy());
    this.sfx.play('boom', { x, vol: small ? 0.6 : 1, rate: small ? 1.1 : 0.95 });
  }

  /** online guest: show the bombs the host sent: [[id, x, y, mine, facing], ...] */
  syncBombs(list) {
    const seen = new Set();
    for (const [id, x, y, mine, facing, ii, oi = -1, aux = 0] of list) {
      const item = ITEMS[ii] || null;
      seen.add(id);
      let b = this.bombs.find((o) => o.id === id);
      if (!b) { b = mine === 9 ? new Toy(this, { id, x, y, oi, mode: TOY_MODES[aux >> 3] || 'can', sim: false, facing, item }) : mine === 8 ? new Paint(this, { id, x, y, oi, mode: PAINT_MODES[aux] || 'floor', sim: false, facing, item }) : mine === 7 ? new FishHook(this, { id, x, y, oi, mode: ['throw', 'up', 'down'][aux >> 2] || 'throw', sim: false, facing, item }) : mine === 6 ? new RevDoor(this, { id, x, y, oi, mode: aux ? 'trap' : 'slam', sim: false, facing, item }) : mine === 5 ? new WaterStream(this, { id, oi, sim: false, facing, item }) : mine === 4 ? new YoYo(this, { id, x, y, oi, mode: ['throw', 'up', 'down'][aux >> 2] || 'throw', sim: false, facing, item }) : mine === 3 ? new Boomerang(this, { id, x, y, sim: false, facing, item }) : mine === 2 ? new Bottle(this, { id, x, y, sim: false, facing, item }) : new Bomb(this, { id, x, y, kind: mine === 1 ? 'mine' : 'throw', scale: aux || 1, sim: false, facing, item }); this.bombs.push(b); }
      b.tx = x; b.ty = y; b.facing = facing; if (mine === 9) b.st = aux & 7; if (mine === 4 || mine === 7) b.phase = aux & 3; if (mine === 5) b.aux = aux; if (mine === 6) b.aux_ = aux;
    }
    this.bombs = this.bombs.filter((b) => { if (!seen.has(b.id)) { b.destroy(); return false; } return true; });
  }

  /** manga-style impact burst: 3 frames (grow, peak, break up) at the hit point. 'slash' points the way the punch went. */
  fx(name, x, y, dir, ang = 0) {
    this.fxAt = { x, t: this.time.now };
    const img = this.add.image(x, y, `fx_${name}_0`).setDepth(72);
    if (ang) img.setAngle(dir < 0 ? -ang : ang);
    if (name === 'slash') { img.setOrigin(dir > 0 ? 0.75 : 0.25, 0.5); img.setFlipX(dir < 0); }
    const seq = [[1, 70], [2, 80]];
    let t = 0; for (const [f, ms] of seq) { t += ms; this.time.delayedCall(t - ms + (f === 1 ? 50 : 0), () => img.setTexture(`fx_${name}_${f}`)); }
    this.time.delayedCall(50 + 70 + 80, () => img.destroy());
  }

  /** the epic layer: slash arcs, shockwaves, rings, pillars, speed lines, feathers (src/fx/Effects.js) */
  vfx(kind, x, y, dir, a, b, c) { this.fxAt = { x, t: this.time.now }; vfx(this, kind, x, y, dir, a, b, c); }

  /** little burst of square sparks */
  spark(x, y, cols, n) {
    this.fxAt = { x, t: this.time.now };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6, d = 7 + Math.random() * 9, c = cols[i % cols.length];
      const r = this.add.rectangle(x, y, 2, 2, (c[0] << 16) | (c[1] << 8) | c[2]).setDepth(70);
      this.tweens.add({ targets: r, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, duration: 170, onComplete: () => r.destroy() });
    }
  }
}
