import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getGame } from './harness.js';
import { Enemy } from '../src/enemies.js';
import { ParticleSystem } from '../src/particles.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}\n         ${err.stack || err.message}`);
    failed++;
  }
}

console.log('==============================================================================');
console.log(' v1.8.43 PIXEL SHIPS, PURPLE METEOR, ADDITIVE MIGHT & VISUAL CLARITY SUITE');
console.log('==============================================================================');

test('1. All 7 ships (including nexus) render cleanly via pixel-art sprite in-game', () => {
  const gameSrc = fs.readFileSync(path.join(ROOT, 'src', 'game.js'), 'utf8');
  assert.ok(gameSrc.includes('nexus: {') && gameSrc.includes('getShipPixelSprite'), 'nexus pixel skin and offscreen sprite baker must exist');
  const game = getGame();
  const ships = ['cyberpunk', 'solar', 'toxic', 'vortex', 'phantom', 'chrono', 'nexus'];
  for (const sId of ships) {
    game.currentSkinId = sId;
    game.player.hitFlash = 0;
    game.player.isFever = false;
    game.player.combatZone = 'rear';
    game.drawPlayerShip();
    game.player.hitFlash = 2;
    game.player.combatZone = 'front';
    game.drawPlayerShip();
    game.player.afterimages = [{ x: 200, y: 500, tilt: 0.1, alpha: 0.8, color: '#00f0ff' }];
    game.drawPlayerAfterimages();
  }
});

test('2. Purple meteor spawn guard: blocked before 45s and max 1 active on screen', () => {
  const game = getGame();
  game.gameTime = 20;
  game.enemies = [];
  for (let i = 0; i < 200; i++) {
    assert.strictEqual(game.getRandomBombType(), 'asteroid_bomb', 'No purple meteor allowed in first 45s');
  }
  game.gameTime = 120;
  game.enemies = [new Enemy(200, 150, 'asteroid_purple', 1.0, 1.0)];
  for (let i = 0; i < 200; i++) {
    assert.strictEqual(game.getRandomBombType(), 'asteroid_bomb', 'No second purple meteor while one is already active');
  }
});

test('3. Purple meteor cascade: off-screen ignored, capped at 170px & max 5 targets, finite damage', () => {
  const game = getGame();
  game.width = 420;
  game.height = 760;
  game.dominoQueue = [];

  // Edge case: off-screen purple meteor at y = -10 must NOT trigger cascade
  const offscreenPurple = new Enemy(200, -10, 'asteroid_purple', 1.0, 1.0);
  const nearTarget = new Enemy(210, 40, 'scout', 1.0, 1.0);
  game.enemies = [offscreenPurple, nearTarget];
  game.triggerPurpleDominoCascade(offscreenPurple);
  assert.strictEqual(game.dominoQueue.length, 0, 'Off-screen purple meteor must never trigger domino cascade');

  // On-screen purple meteor with 10 close enemies + 10 far enemies
  const purple = new Enemy(200, 300, 'asteroid_purple', 1.0, 1.0);
  game.enemies = [purple];
  for (let i = 0; i < 10; i++) {
    game.enemies.push(new Enemy(200 + (i - 5) * 20, 300 + 30, 'scout', 1.0, 1.0));
  }
  for (let i = 0; i < 10; i++) {
    game.enemies.push(new Enemy(200, 620 + i * 5, 'scout', 1.0, 1.0));
  }
  game.triggerPurpleDominoCascade(purple);
  assert.strictEqual(game.dominoQueue.length, 5, `Domino cascade must cap at 5 local targets, got ${game.dominoQueue.length}`);
  for (const item of game.dominoQueue) {
    const d = Math.hypot(item.target.x - purple.x, item.target.y - purple.y);
    assert.ok(d <= 170, `Queued target distance ${d} must be <= 170px`);
  }

  // Finite damage test: a 500 HP cruiser must NOT be insta-killed by executeDominoExplosion
  const tank = new Enemy(210, 310, 'cruiser', 1.0, 1.0);
  tank.hp = 500;
  tank.maxHp = 500;
  game.player.damageMultiplier = 1.0;
  game.executeDominoExplosion({ target: tank, fromX: 200, fromY: 300, targetX: 210, targetY: 310, radius: 20 });
  assert.ok(tank.hp > 0 && tank.hp < 500, `High-HP enemy must take finite blast damage, not insta-die (hp=${tank.hp})`);
});

test('4. Additive Might pool prevents exponential multiplicative damage spikes', () => {
  const game = getGame();
  game.player.damageMultiplier = 1.0;
  game.applyUpgrade('corrupted_overdrive'); // +0.35 -> 1.35
  game.applyUpgrade('corrupted_glass_cannon'); // +0.30 -> 1.65
  game.applyUpgrade('bonus_overdrive'); // +0.06 -> 1.71
  game.applyUpgrade('lb_might'); // +0.08 -> 1.79
  assert.ok(Math.abs(game.player.damageMultiplier - 1.79) < 0.001, `Expected additive 1.79, got ${game.player.damageMultiplier}`);

  // Still clamps cleanly at hard caps 11.0 (normal) and 15.0 (Limit Break)
  game.player.damageMultiplier = 10.8;
  game.applyUpgrade('corrupted_overdrive');
  assert.strictEqual(game.player.damageMultiplier, 11.0, 'Additive normal Might must clamp at 11.0x');

  game.player.damageMultiplier = 14.95;
  game.applyUpgrade('lb_might');
  assert.strictEqual(game.player.damageMultiplier, 15.0, 'Additive Limit Break Might must clamp at 15.0x');
});

test('5. Ugly SINGULARITY/GODLIKE combo spam removed & radio callouts throttled', () => {
  const gameSrc = fs.readFileSync(path.join(ROOT, 'src', 'game.js'), 'utf8');
  assert.ok(!gameSrc.includes('SINGULARITY TRANSCENDENCE'), 'Ugly SINGULARITY TRANSCENDENCE combo spam must be removed');
  assert.ok(!gameSrc.includes('HYPER-FEVER OVERDRIVE'), 'Ugly HYPER-FEVER OVERDRIVE combo spam must be removed');
  assert.ok(!gameSrc.includes("triggerRadioCallout('singularity_active')"), 'Spammy singularity_active radio callout must be removed');

  const game = getGame();
  game._radioCooldowns = {};
  game._lastRadioAnyAt = 0;
  game.radioCalloutHistory = [];
  game.triggerRadioCallout('overdrive_ready');
  game.triggerRadioCallout('overdrive_ready'); // must be throttled
  assert.strictEqual(game.radioCalloutHistory.length, 1, 'Duplicate non-boss radio callout within cooldown must be throttled');

  // Critical boss warning still bypasses throttle immediately
  game.triggerRadioCallout('boss_detected');
  assert.strictEqual(game.radioCalloutHistory.length, 2, 'Critical boss_detected callout must never be blocked by cooldown');
});

test('6. Visual clarity: 5-layer Z-order (player bullets at 0.75 alpha below enemies) & muted flashes', () => {
  const gameSrc = fs.readFileSync(path.join(ROOT, 'src', 'game.js'), 'utf8');
  const bulletsIdx = gameSrc.indexOf('this.drawPlayerBullets();');
  const enemiesIdx = gameSrc.indexOf('for (let enemy of this.enemies) {\n      enemy.draw(ctx);');
  const enemiesIdxCrlf = gameSrc.indexOf('for (let enemy of this.enemies) {\r\n      enemy.draw(ctx);');
  const eIdx = enemiesIdx !== -1 ? enemiesIdx : enemiesIdxCrlf;
  assert.ok(bulletsIdx !== -1 && eIdx !== -1 && bulletsIdx < eIdx, 'Player bullets must draw BEFORE enemies (Z-order)');
  assert.ok(gameSrc.includes('ctx.globalAlpha = 0.75;'), 'Player bullets must draw at 75% brightness');

  const partSrc = fs.readFileSync(path.join(ROOT, 'src', 'particles.js'), 'utf8');
  assert.ok(!partSrc.includes("globalCompositeOperation = 'lighter'"), 'Additive lighter washout must be removed from particles.js');

  const ps = new ParticleSystem();
  ps.triggerFlash('#ffffff', 0.9);
  assert.ok(ps.screenFlashAlpha <= 0.10, `Screen flash alpha must clamp <= 0.10, got ${ps.screenFlashAlpha}`);
});

console.log('==============================================================================');
console.log(` v1.8.43 SUITE RESULT: ${passed} passed, ${failed} failed`);
console.log('==============================================================================');
if (failed > 0) process.exit(1);
process.exit(0);
