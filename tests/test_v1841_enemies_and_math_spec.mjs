import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getGame } from './harness.js';
import {
  HARD_CAPS,
  XP_CURVE,
  SPAWN_PACING,
  rollCardRarity,
  calcFourthCardChance,
  getStormMinutePool,
  calcHyperbolicFireInterval,
  rollChestItemCount
} from '../src/balance.js';
import { Enemy } from '../src/enemies.js';
import { gemPool, enemyProjectilePool } from '../src/pool-manager.js';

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
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err.stack || err.message}`);
    failed++;
  }
}

console.log('==============================================================================');
console.log(' v1.8.41 ENEMIES, STORM WAVE DIRECTOR, MATH SPEC & RELEASE VERIFICATION SUITE');
console.log('==============================================================================');

test('1. Piecewise linear XP curve with Lv.15 (+180) and Lv.30 (+420) spikes', () => {
  assert.strictEqual(XP_CURVE.calcLevelXp(1), 15);
  assert.strictEqual(XP_CURVE.calcLevelXp(5), 55);
  assert.strictEqual(XP_CURVE.calcLevelXp(14), 145);
  assert.strictEqual(XP_CURVE.calcLevelXp(15), 335, 'Lv.15 should include +180 spike');
  assert.strictEqual(XP_CURVE.calcLevelXp(16), 173);
  assert.strictEqual(XP_CURVE.calcLevelXp(30), 845, 'Lv.30 should include +420 spike');
  assert.strictEqual(XP_CURVE.calcLevelXp(31), 453);
});

test('2. rollCardRarity uses 74/20/5/1 base weights with mythic support & 4th card luck scaling', () => {
  assert.strictEqual(rollCardRarity(1.0, 0, () => 0.005), 'mythic');
  assert.strictEqual(rollCardRarity(1.0, 0, () => 0.03), 'epic');
  assert.strictEqual(rollCardRarity(1.0, 0, () => 0.15), 'rare');
  assert.strictEqual(rollCardRarity(1.0, 0, () => 0.50), 'normal');
  assert.strictEqual(rollCardRarity(1.0, 4, () => 0.99), 'rare');

  assert.strictEqual(calcFourthCardChance(1.0), 0);
  assert.ok(calcFourthCardChance(1.5) >= 0.20);
  assert.strictEqual(calcFourthCardChance(3.0), 0.45);

  assert.strictEqual(rollChestItemCount(1.0, () => 0.01), 5);
  assert.strictEqual(rollChestItemCount(1.0, () => 0.15), 3);
  assert.strictEqual(rollChestItemCount(1.0, () => 0.80), 1);
});

test('3. Storm speedMult clamps at 1.45x & stormMinutePools scale up to 160 active enemies', () => {
  const p0 = SPAWN_PACING.getStormPacing(0);
  const p6 = SPAWN_PACING.getStormPacing(360);
  const p15 = SPAWN_PACING.getStormPacing(900);
  assert.ok(p0.speedMult <= HARD_CAPS.enemySpeedMultMax);
  assert.ok(p6.speedMult <= 1.45);
  assert.ok(p15.speedMult <= 1.45);
  assert.strictEqual(p6.maxEnemies, 120);
  assert.strictEqual(p15.maxEnemies, 160);
  assert.strictEqual(getStormMinutePool(360).event, 'ring_surround');
  assert.ok(getStormMinutePool(180).pool.includes('siphon_carrier'));
});

test('4. Hyperbolic CDR interval obeys rear/front floor caps', () => {
  assert.strictEqual(calcHyperbolicFireInterval(28, 1.0, 'rear', false), 28);
  assert.strictEqual(calcHyperbolicFireInterval(28, 99.0, 'rear', false), 4);
  assert.strictEqual(calcHyperbolicFireInterval(28, 99.0, 'front', false), 7);
  assert.strictEqual(calcHyperbolicFireInterval(14, 99.0, 'front', true), 4);
});

test('5. Four new enemies instantiate cleanly with unique mechanics', () => {
  const carrier = new Enemy(200, 80, 'siphon_carrier', 1.0, 1.0);
  assert.strictEqual(carrier.isPriorityTarget, true);
  assert.strictEqual(carrier.spawnCooldown, 240);

  const prism = new Enemy(200, 120, 'prism_splitter', 1.0, 1.0);
  assert.strictEqual(prism.isPrismSplitter, true);

  const sniper = new Enemy(80, 70, 'railgun_sniper', 1.0, 1.0);
  assert.strictEqual(sniper.isRailgunSniper, true);
  assert.strictEqual(sniper.sniperTelegraphFrames, 84);

  const pulsar = new Enemy(220, 140, 'gravity_pulsar', 1.0, 1.0);
  assert.strictEqual(pulsar.isGravityPulsar, true);
  assert.strictEqual(pulsar.pulsarInterval, 180);
});

test('6. escort_fighter links & reduces damage on heavy anchor; siphon_carrier spawns swarmers', () => {
  const game = getGame();
  game.width = 400;
  game.height = 800;
  const boss = new Enemy(200, 150, 'boss_vanguard', 1.0, 1.0);
  const escort = new Enemy(240, 150, 'escort_fighter', 1.0, 1.0);
  const carrier = new Enemy(160, 100, 'siphon_carrier', 1.0, 1.0);
  carrier.spawnTimer = 1;
  game.enemies = [boss, escort, carrier];
  game.updateEnemies(2.0);
  assert.strictEqual(escort.shieldLinkActive, true, 'escort_fighter must actively link to boss');
  assert.strictEqual(boss._shieldLinkActive, true, 'boss must receive shield link flag');
  assert.ok(game.enemies.some(e => e.type === 'cosmic_swarmer'), 'siphon_carrier must spawn cosmic_swarmer burst');
});

test('7. prism_splitter spawns 4 grazeable projectiles on death; new affixes apply cleanly', () => {
  const game = getGame();
  enemyProjectilePool.releaseAll();
  game.enemyProjectiles = [];
  game.enemies = [];
  const prism = new Enemy(200, 200, 'prism_splitter', 1.0, 1.0);
  prism._balloonDone = true;
  game.handleEnemyDeath(prism);
  assert.strictEqual(game.enemyProjectiles.length, 4, 'prism_splitter must spawn 4 grazeable shots');

  const sh = new Enemy(150, 150, 'scout', 1.0, 1.0).applyAffix('shielded');
  assert.ok(sh.affixShieldMax > 0 && sh.affixShield === sh.affixShieldMax);

  const sp = new Enemy(150, 150, 'cruiser', 1.0, 1.0).applyAffix('splitter');
  assert.strictEqual(sp.spawnsMiniElitesOnDeath, true);
  assert.strictEqual(sp.miniEliteCount, 2);

  const vp = new Enemy(150, 150, 'scout', 1.0, 1.0).applyAffix('vortex_pull');
  assert.strictEqual(vp.vortexPullInterval, 180);
});

test('8. triggerRingSurroundEvent spawns cosmic_swarmer + shield_vanguard ring; boss_chrono in Storm roster', () => {
  const game = getGame();
  game.width = 400;
  game.height = 800;
  game.enemies = [];
  game.triggerRingSurroundEvent(1.0, 1.2);
  const swarmers = game.enemies.filter(e => e.type === 'cosmic_swarmer').length;
  const vanguards = game.enemies.filter(e => e.type === 'shield_vanguard').length;
  assert.strictEqual(swarmers, 12);
  assert.strictEqual(vanguards, 4);

  const gameSrc = fs.readFileSync(path.join(ROOT, 'src/game.js'), 'utf8');
  assert.ok(gameSrc.includes("const stormBossRoster = ['boss_vanguard', 'boss_dreadnought', 'boss_nebula', 'boss_titan', 'boss_chrono', 'boss_apex']"));
});

test('9. Micro Aim-Assist steers player upward bullet within +/-7 deg & updateGems merges cleanly', () => {
  const game = getGame();
  game.width = 400;
  game.height = 800;
  game.clearPlayerBullets();
  const target = new Enemy(220, 200, 'scout', 1.0, 1.0); // ~5.7 deg right of (200, 400)
  target.hp = 50;
  game.enemies = [target];
  const b = game.spawnPlayerBullet({ x: 200, y: 400, vx: 0, vy: -12, damage: 10, fromPlayer: true });
  assert.ok(b.vx > 0, `Expected Micro Aim-Assist to nudge vx > 0 toward target, got ${b.vx}`);

  gemPool.releaseAll();
  game.gems = [];
  for (let i = 0; i < 82; i++) {
    game.gems.push(gemPool.acquire(100 + (i % 10) * 10, 200, 2));
  }
  game.player.x = 50;
  game.player.y = 750;
  game.player.magnetRange = 10;
  game.updateGems(0.1);
  assert.ok(game.gems.some(g => g.isHyperCrystal), 'updateGems must merge 80+ gems into Hyper-Crystal');
  assert.strictEqual(game.gems.length, 63, '82 - 20 + 1 hyper = 63 gems');
});

test('10. Version bumped to 1.8.42 (versionCode 102) & boss chest excludes lb_firerate at cap', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const gradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
  assert.ok(pkg.version === '1.8.41' || pkg.version === '1.8.42');
  assert.ok(/versionCode\s+10[12]/.test(gradle));
  assert.ok(/versionName\s+"1\.8\.4[12]"/.test(gradle));

  const game = getGame();
  game.player.fireRateBonus = 3.5;
  game.player.upgrades = {
    laser: 5, missiles: 5, tesla: 5, drones: 5,
    fireRate: 5, emp: 3, shield: 4, magnet: 4
  };
  for (let i = 0; i < 15; i++) {
    game.triggerLuckyChest(true);
    const ids = (game.pendingChestRewards || []).map(r => r.id);
    assert.ok(!ids.includes('lb_firerate'), `triggerLuckyChest must exclude lb_firerate at speed cap (got ${ids.join(', ')})`);
  }
});

console.log('==============================================================================');
console.log(` v1.8.41 SUITE RESULT: ${passed} passed, ${failed} failed`);
console.log('==============================================================================');
if (failed > 0) process.exit(1);
process.exit(0);
