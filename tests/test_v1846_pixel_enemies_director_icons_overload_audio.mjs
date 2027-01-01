import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Minimal DOM/browser shims for headless Node test execution
globalThis.window = globalThis.window || { innerWidth: 420, innerHeight: 840, addEventListener() {}, removeEventListener() {} };
globalThis.localStorage = globalThis.localStorage || {
  _map: new Map(),
  getItem(k) { return this._map.has(k) ? this._map.get(k) : null; },
  setItem(k, v) { this._map.set(k, String(v)); },
  removeItem(k) { this._map.delete(k); }
};
globalThis.document = globalThis.document || {
  documentElement: { lang: 'tr' },
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => ({ getContext: () => null, style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {} })
};

const { Enemy, PIXEL_SHIPS } = await import('../src/enemies.js');
const { COSMIC_RELICS } = await import('../src/relics.js');
const { getUpgradePixelSvg, getBadgePixelSvg, getUiPixelIconSvg } = await import('../src/pixel-art.js');
const { sounds } = await import('../src/audio.js');

let passed = 0;
let failed = 0;
function check(name, fn) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}: ${err.message}`);
    failed++;
  }
}

console.log('==============================================================================');
console.log(' v1.8.46 PIXEL ENEMIES, WAVE DIRECTOR, ICON OVERHAUL, OVERLOAD & AUDIO SUITE');
console.log('==============================================================================');

// 1. Pixel-Art Enemy Ships
check('1. All 14 enemy ship classes exist in PIXEL_SHIPS and render via crisp fillRect blocks', () => {
  const shipTypes = [
    'scout', 'cruiser', 'dive_bomber', 'kamikaze', 'escort_fighter',
    'shield_vanguard', 'tether_drone', 'elite_scout', 'cargo_freighter',
    'siphon_carrier', 'prism_splitter', 'railgun_sniper', 'gravity_pulsar',
    'cosmic_swarmer'
  ];
  for (const type of shipTypes) {
    const e = new Enemy(200, 200, type, 1.0, 1.0);
    let fillRectCount = 0;
    const mockCtx = {
      save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      beginPath() {}, arc() {}, stroke() {}, fill() {}, moveTo() {}, lineTo() {}, closePath() {},
      setLineDash() {}, fillText() {}, drawImage() {},
      fillRect() { fillRectCount++; },
      strokeRect() {},
      globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: ''
    };
    e.draw(mockCtx);
    assert.ok(fillRectCount >= 12, `Expected >=12 pixel fillRect calls for ${type}, got ${fillRectCount}`);
    // Hit flash edge case
    e.hitFlash = 4;
    fillRectCount = 0;
    e.draw(mockCtx);
    assert.ok(fillRectCount >= 12, `Expected >=12 pixel fillRect calls on hitFlash for ${type}`);
  }
  assert.ok(Object.keys(PIXEL_SHIPS).length >= 14, 'PIXEL_SHIPS should define at least 14 enemy ship sprites');
});

// 2. Complete Icon Overhaul & Distinct Quantum Magnet vs Magnetic Overdrive
check('2. All 20 Cosmic Relics have unique icon keys and distinct crisp 16x16 pixel SVGs', () => {
  const iconKeys = COSMIC_RELICS.map(r => r.icon);
  const uniqueKeys = new Set(iconKeys);
  assert.equal(uniqueKeys.size, COSMIC_RELICS.length, `Expected ${COSMIC_RELICS.length} unique relic icons, got ${uniqueKeys.size}`);

  const magnetSvg = getBadgePixelSvg('magnet', 'md');
  const magOverdriveSvg = getBadgePixelSvg('magnetic_overdrive', 'md');
  const astralSvg = getBadgePixelSvg('astral_harvester', 'md');

  assert.ok(magnetSvg.includes('shape-rendering="crispEdges"'), 'magnet SVG must be crisp pixel art');
  assert.ok(magOverdriveSvg.includes('shape-rendering="crispEdges"'), 'magnetic_overdrive SVG must be crisp pixel art');
  assert.notEqual(magnetSvg, magOverdriveSvg, 'magnet (Kuantum Çekici) and magnetic_overdrive (Manyetik Aşırı Yük) MUST NOT be identical');
  assert.notEqual(magnetSvg, astralSvg, 'magnet and astral_harvester MUST NOT be identical');

  for (const r of COSMIC_RELICS) {
    const svg = getBadgePixelSvg(r.icon, 'md');
    assert.ok(svg.startsWith('<svg') && svg.includes('viewBox="0 0 16 16"'), `Relic ${r.id} icon failed to render 16x16 SVG`);
  }
  for (const upg of ['laser', 'fireRate', 'missiles', 'tesla', 'drones', 'emp', 'shield', 'magnet', 'hull', 'power_core', 'cooldown_cooler']) {
    const svg = getUpgradePixelSvg(upg);
    assert.ok(svg.startsWith('<svg') && svg.includes('crispEdges'), `Upgrade ${upg} icon failed`);
  }
  assert.ok(getUiPixelIconSvg('dock_hangar').includes('crispEdges'));
});

// 3. Center-Outward Overload Fill & Top Overload Badge HTML/CSS
check('3. Overload HUD badge in index.html & style.css uses crisp pixel icon & clean pill styling', () => {
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  const css = fs.readFileSync(path.resolve('src/style.css'), 'utf8');
  const badgeMatch = html.match(/id="overload-badge"[\s\S]{0,450}/);
  assert.ok(badgeMatch, 'overload-badge must exist in index.html');
  assert.ok(badgeMatch[0].includes('shape-rendering="crispEdges"'), 'overload-badge must use crisp pixel icon');
  assert.ok(!badgeMatch[0].includes('M5 1c0 2-2'), 'old smooth flame path must be removed from overload-badge');
  assert.ok(css.includes('.overload-hud-badge') && css.includes('border-radius: 999px;'), 'overload-hud-badge should use sleek pill styling');
});

// 4. Center-Outward Overload Fill math & Wave Director logic in src/game.js
check('4. src/game.js contains center-outward overload fill & mathematical Wave Director methods', () => {
  const gameSrc = fs.readFileSync(path.resolve('src/game.js'), 'utf8');
  assert.ok(gameSrc.includes('const fillHalf = halfMax * ratio;'), 'drawOverdriveBar must expand symmetrically from center');
  assert.ok(gameSrc.includes('ctx.fillRect(cx - fillHalf, y, fillHalf * 2, barHeight);'), 'fillRect must draw center-outward');
  assert.ok(gameSrc.includes('getDirectorPacingState(gameTime = 0)'), 'Wave Director pacing method must exist');
  assert.ok(gameSrc.includes('getActiveThreatMetrics()'), 'Unified threat budget method must exist');
  assert.ok(gameSrc.includes('pickFairSpawnX(minGap = 54)'), 'Fair 5-lane escape corridor allocator must exist');
  assert.ok(gameSrc.includes('applyEnemySeparation(dt = 1)'), 'Soft enemy separation must exist');
  assert.ok(gameSrc.includes('sounds.playEnemyShot(shotKind)'), 'Enemy shot audio must be wired');
  assert.ok(gameSrc.includes('sounds.playGameOver()'), 'Game over audio must be wired');
  assert.ok(gameSrc.includes('sounds.playPause(true)'), 'Pause audio must be wired');
  assert.ok(gameSrc.includes('sounds.playExit()'), 'Exit audio must be wired');
  assert.ok(gameSrc.includes('sounds.playMagneticOverdrive()'), 'Magnetic Overdrive audio must be wired');
});

// 5. Procedural Audio Engine Overhaul (mock Web AudioContext + edge cases)
check('5. Audio engine builds warm highshelf chain & plays all overhauled/new event SFX cleanly', () => {
  let oscCount = 0;
  let filterCount = 0;
  let highshelfCreated = false;

  function makeParam() {
    return {
      value: 0,
      setValueAtTime() {},
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
      cancelScheduledValues() {}
    };
  }
  const mockCtx = {
    currentTime: 1.0,
    sampleRate: 44100,
    state: 'running',
    destination: {},
    createGain() { return { gain: makeParam(), connect() {}, disconnect() {} }; },
    createDynamicsCompressor() {
      return { threshold: makeParam(), knee: makeParam(), ratio: makeParam(), attack: makeParam(), release: makeParam(), connect() {}, disconnect() {} };
    },
    createBiquadFilter() {
      filterCount++;
      const f = {
        _type: 'lowpass',
        get type() { return this._type; },
        set type(v) { this._type = v; if (v === 'highshelf') highshelfCreated = true; },
        frequency: makeParam(),
        gain: makeParam(),
        Q: makeParam(),
        connect() {},
        disconnect() {}
      };
      return f;
    },
    createOscillator() {
      oscCount++;
      return { type: 'sine', frequency: makeParam(), connect() {}, disconnect() {}, start() {}, stop() {}, onended: null };
    },
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; },
    createBufferSource() { return { buffer: null, connect() {}, disconnect() {}, start() {}, stop() {}, onended: null }; },
    resume: () => Promise.resolve(),
    suspend: () => Promise.resolve()
  };

  globalThis.window.AudioContext = function MockAC() { return mockCtx; };
  sounds.ctx = null;
  sounds.isMuted = false;
  sounds.audioLevel = 8;
  sounds.init();
  assert.ok(highshelfCreated, 'Master audio chain must include highshelf warmth tamer');

  // Exercise every overhauled and new sound method
  const methods = [
    () => sounds.playPlayerHit(),
    () => sounds.playShieldHit(),
    () => sounds.playEMP(),
    () => sounds.playLevelUp(),
    () => sounds.playCardSelect(),
    () => sounds.playClick(),
    () => sounds.playUiBack(),
    () => sounds.playExit(),
    () => sounds.playPause(true),
    () => sounds.playPause(false),
    () => sounds.playGameOver(),
    () => sounds.playEnemyShot('light'),
    () => { mockCtx.currentTime += 0.2; sounds.playEnemyShot('sniper'); },
    () => { mockCtx.currentTime += 0.2; sounds.playEnemyShot('boss'); },
    () => sounds.playMagneticOverdrive(),
    () => sounds.playEquip(),
    () => sounds.playDenied(),
    () => sounds.playBossAlarm(),
    () => sounds.playHitmarker(),
    () => sounds.playPowerup()
  ];
  for (const fn of methods) fn();
  assert.ok(oscCount >= 20, `Expected >=20 oscillators across all SFX, got ${oscCount}`);
  assert.ok(filterCount >= 10, `Expected >=10 filters across all SFX, got ${filterCount}`);

  // Edge case: enemy shot throttle blocks rapid back-to-back calls within 10ms
  const beforeThrottle = oscCount;
  sounds.playEnemyShot('light');
  assert.equal(oscCount, beforeThrottle, 'playEnemyShot must throttle rapid repeated calls');

  // Edge case: muted engine produces 0 oscillators
  sounds.isMuted = true;
  const beforeMute = oscCount;
  sounds.playPlayerHit();
  sounds.playGameOver();
  sounds.playMagneticOverdrive();
  assert.equal(oscCount, beforeMute, 'Muted audio engine must produce 0 oscillators');
});

check('6. Zero missing badge/upgrade icons & zero missing sounds.play* methods called by game.js', () => {
  const gameSrc = fs.readFileSync(path.resolve('src/game.js'), 'utf8');

  // Every literal getPixelIconSvg('key') in game.js must resolve to a non-empty pixel SVG
  const badgeKeys = new Set();
  for (const m of gameSrc.matchAll(/getPixelIconSvg\(\s*['"]([^'"]+)['"]/g)) badgeKeys.add(m[1]);
  for (const extra of ['rocket', 'sparkles', 'repair', 'magma', 'quantum', 'toxic', 'void']) badgeKeys.add(extra);
  for (const k of badgeKeys) {
    const svg = getBadgePixelSvg(k, 'sm');
    assert.ok(svg && svg.includes('<svg') && svg.includes('crispEdges'), `Badge icon "${k}" must render crisp pixel SVG`);
  }

  // Corrupted & limit-break cards must not fall back to default power_core
  const fallbackSvg = getUpgradePixelSvg('__NONEXISTENT_FALLBACK__');
  for (const cardId of ['corrupted_overdrive', 'corrupted_glass_cannon', 'corrupted_hyper_magnet', 'lb_hull_repair', 'repair', 'bonus_crystals']) {
    const svg = getUpgradePixelSvg(cardId);
    assert.ok(svg && svg !== fallbackSvg, `Upgrade card "${cardId}" must have a dedicated pixel sprite`);
  }

  // Every sounds.play*() method called in game.js must exist on sounds
  for (const m of gameSrc.matchAll(/sounds\.(play[A-Za-z0-9_]+)\s*\(/g)) {
    const fnName = m[1];
    assert.equal(typeof sounds[fnName], 'function', `sounds.${fnName} is called in game.js and must exist in audio.js`);
  }

  // Deferred pauseAudio suspend must not immediately freeze playPause(true)
  let suspendCalls = 0;
  sounds.ctx = {
    state: 'running',
    currentTime: 2.0,
    suspend: () => { suspendCalls++; return Promise.resolve(); },
    resume: () => Promise.resolve()
  };
  sounds.pauseAudio({ deferSuspendMs: 160 });
  assert.equal(suspendCalls, 0, 'pauseAudio with deferSuspendMs must not suspend synchronously');
  sounds.resumeAudio(); // cancels pending timer

  // Single applyEnemySeparation call per frame & _directorPauseTimer reset in startGame
  const sepCalls = (gameSrc.match(/this\.applyEnemySeparation\(dt\)/g) || []).length;
  assert.equal(sepCalls, 1, `applyEnemySeparation(dt) should be called once per frame, found ${sepCalls}`);
  assert.ok(gameSrc.includes('this._directorPauseTimer = 0;'), '_directorPauseTimer must be reset in startGame()');
});

console.log('==============================================================================');
console.log(` v1.8.46 SUITE RESULT: ${passed} passed, ${failed} failed`);
console.log('==============================================================================');
if (failed > 0) process.exit(1);
