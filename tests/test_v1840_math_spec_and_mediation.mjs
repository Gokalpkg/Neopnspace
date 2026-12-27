import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getGame } from './harness.js';
import {
  BALANCE_CONFIG,
  HARD_CAPS,
  WAVE_DIRECTOR_CONFIG,
  RNG_CONFIG,
  calcEnemyDamageScale,
  clampDamageMultiplier,
  clampAreaMultiplier,
  rollCardRarity,
  segmentCircleIntersects
} from '../src/balance.js';
import { Enemy, EnemyProjectile, Gem } from '../src/enemies.js';
import { gemPool, enemyProjectilePool, playerBulletPool } from '../src/pool-manager.js';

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
console.log(' v1.8.40 MATH SPEC, 7 BUG FIXES, LUCK/PITY & MEDIATION REGRESSION SUITE');
console.log('==============================================================================');

test('1. balance_config.json loads as single source of truth with valid hardCaps & waveDirector', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/balance_config.json'), 'utf8'));
  assert.strictEqual(raw.schemaVersion, '2.0.0');
  assert.strictEqual(BALANCE_CONFIG.schemaVersion, '2.0.0');
  assert.strictEqual(HARD_CAPS.mightMax, 11.0);
  assert.strictEqual(HARD_CAPS.mightLimitBreakMax, 15.0);
  assert.strictEqual(HARD_CAPS.areaMax, 3.5);
  assert.strictEqual(HARD_CAPS.otherSpeedMultCap, 2.60);
  assert.strictEqual(WAVE_DIRECTOR_CONFIG.enemyDmgPerMinute, 0.22);
  assert.strictEqual(RNG_CONFIG.rarePityLevels, 4);
});

test('2. Bug #1: getDifficultyScale() and Storm enemy damage scale with elapsed time & clamp safely', () => {
  assert.strictEqual(calcEnemyDamageScale(0, 0), 1.0);
  assert.ok(Math.abs(calcEnemyDamageScale(10, 0) - 3.2) < 1e-6, '10 min should be 1 + 0.22*10 = 3.2x');
  assert.ok(Math.abs(calcEnemyDamageScale(12, 1) - (3.64 * 1.25)) < 1e-6, '12 min + loop 1 should apply +25%');
  assert.strictEqual(calcEnemyDamageScale(500, 10), HARD_CAPS.enemyDamageScaleMax, 'Extreme time must clamp safely');

  const game = getGame();
  game.currentMode = 'storm';
  game.gameTime = 0;
  const s0 = game.getDifficultyScale();
  game.gameTime = 600; // 10 minutes
  const s10 = game.getDifficultyScale();
  assert.strictEqual(s0, 1.0);
  assert.ok(s10 > 3.1 && s10 < 3.3, `Expected ~3.2x at 10m in Storm, got ${s10}`);
});

test('3. Bug #2: player.areaMultiplier (capped at 3.5x) scales Proximity Mines, EMP, and lb_area', () => {
  assert.strictEqual(clampAreaMultiplier(1.0), 1.0);
  assert.strictEqual(clampAreaMultiplier(9.9), 3.5);
  assert.strictEqual(clampAreaMultiplier(0.1), 0.5);

  const game = getGame();
  game.player.areaMultiplier = 1.0;
  const mineBase = game.deployProximityMine(180, 300, 1);
  game.player.areaMultiplier = 2.0;
  const mineScaled = game.deployProximityMine(180, 300, 1);
  assert.strictEqual(mineScaled.blastRadius, mineBase.blastRadius * 2, 'Mine blastRadius must scale with areaMultiplier');
  assert.strictEqual(mineScaled.triggerRadius, mineBase.triggerRadius * 2, 'Mine triggerRadius must scale with areaMultiplier');

  // Verify lb_area increments up to 3.5x cap (previously capped at 2.5 and unwired)
  game.player.areaMultiplier = 3.45;
  game.applyUpgrade('lb_area');
  assert.strictEqual(game.player.areaMultiplier, 3.5, 'lb_area must cap at 3.5x');

  // Verify EMP radius scales with areaMultiplier (clears projectile at 320px only when areaMultiplier >= 1.6)
  game.player.upgrades.emp = 1; // base radius = 210
  game.player.x = 200;
  game.player.y = 400;
  game.player.areaMultiplier = 1.0;
  game.enemyProjectiles = [EnemyProjectile.spawn(200, 80, Math.PI / 2, 1, 'scout')]; // 320px away
  game.triggerEMP();
  assert.strictEqual(game.enemyProjectiles.length, 1, 'At 1.0x area, 320px projectile is outside 210px EMP');

  game.player.areaMultiplier = 2.0; // 420px EMP
  game.triggerEMP();
  assert.strictEqual(game.enemyProjectiles.length, 0, 'At 2.0x area, 320px projectile is cleared by 420px EMP');
});

test('4. Bug #3: lb_firerate is excluded from Limit Break pool when otherSpeedMult >= 2.60', () => {
  const game = getGame();
  game.player.fireRateBonus = 1.0;
  assert.ok(game.getEffectiveOtherSpeedMult() < 2.60, 'Fresh player should be below 2.60x speed cap');

  game.player.fireRateBonus = 3.5; // pushes otherSpeedMult to cap 2.60
  assert.strictEqual(game.getEffectiveOtherSpeedMult(), 2.60, 'otherSpeedMult must clamp at 2.60');

  // Fill all 4+4 slots & max upgrades so Limit Break pool is drawn
  game.player.upgrades = {
    laser: 5, missiles: 5, tesla: 5, drones: 5,
    fireRate: 5, emp: 3, shield: 4, magnet: 4
  };
  for (let trial = 0; trial < 20; trial++) {
    game.state = 'PLAYING';
    game.triggerLevelUp(true);
    const ids = (game.currentLevelChoices || []).map(c => c.id);
    assert.ok(ids.length === 3, `Expected 3 choices, got ${ids.length}`);
    assert.ok(!ids.includes('lb_firerate'), `lb_firerate must never appear when fire rate is capped (got ${ids.join(', ')})`);
  }
});

test('5. Bug #4: damageMultiplier clamps safely at 11.0x normal and 15.0x Limit Break', () => {
  assert.strictEqual(clampDamageMultiplier(99, false), 11.0);
  assert.strictEqual(clampDamageMultiplier(99, true), 15.0);

  const game = getGame();
  game.player.damageMultiplier = 10.8;
  game.applyUpgrade('corrupted_overdrive'); // additive +0.35 -> 11.15 -> clamped to 11.0
  assert.strictEqual(game.player.damageMultiplier, 11.0, 'Normal/corrupted upgrade must clamp at 11.0x');

  game.player.damageMultiplier = 14.95;
  game.applyUpgrade('lb_might'); // additive +0.08 -> 15.03 -> clamped to 15.0
  assert.strictEqual(game.player.damageMultiplier, 15.0, 'lb_might must clamp at 15.0x');
});

test('6. Bug #5: SpatialHashGrid wires into player-bullet vs enemy collision in updateEnemies', () => {
  const game = getGame();
  game.width = 400;
  game.height = 800;
  game.enemies = [];
  game.clearPlayerBullets();
  game.enemyProjectiles = [];

  const hitTarget = new Enemy(200, 250, 'scout', 1.0);
  hitTarget.hp = 100;
  hitTarget.maxHp = 100;
  const farEnemy = new Enemy(360, 600, 'scout', 1.0);
  farEnemy.hp = 100;
  farEnemy.maxHp = 100;
  game.enemies.push(hitTarget, farEnemy);

  game.spawnPlayerBullet({
    x: 200,
    y: 250,
    prevX: 200,
    prevY: 270,
    vx: 0,
    vy: -12,
    damage: 25,
    w: 6,
    h: 14,
    fromPlayer: true
  });

  let queried = 0;
  const origQuery = game.enemySpatialGrid.query.bind(game.enemySpatialGrid);
  game.enemySpatialGrid.query = (...args) => {
    queried++;
    return origQuery(...args);
  };

  game.updateEnemies(1.0);
  assert.ok(queried >= 1, 'updateEnemies must query enemySpatialGrid for player bullets');
  assert.ok(hitTarget.hp < 100, `Target enemy should take bullet damage via SpatialHashGrid (hp=${hitTarget.hp})`);
  assert.strictEqual(farEnemy.hp, 100, 'Distant enemy must remain untouched');
});

test('7. Bug #6: EnemyProjectile & Gem pools recycle cleanly without raw splice leaks', () => {
  enemyProjectilePool.releaseAll();
  const p1 = EnemyProjectile.spawn(100, 100, Math.PI / 2, 4, 'boss_titan');
  assert.strictEqual(enemyProjectilePool.getActiveCount(), 1);
  assert.strictEqual(p1.prevX, 100);
  assert.strictEqual(p1.prevY, 100);

  const game = getGame();
  game.enemyProjectiles = [p1];
  game.removeEnemyProjectile(0);
  assert.strictEqual(game.enemyProjectiles.length, 0);
  assert.strictEqual(enemyProjectilePool.getActiveCount(), 0, 'removeEnemyProjectile must release back to pool');

  const p2 = EnemyProjectile.spawn(120, 130, 0, 5, 'scout');
  assert.strictEqual(p2, p1, 'enemyProjectilePool must recycle released instance');
  enemyProjectilePool.releaseAll();

  gemPool.releaseAll();
  const g1 = Gem.spawn(50, 60, 3);
  assert.strictEqual(gemPool.getActiveCount(), 1);
  Gem.release(g1);
  assert.strictEqual(gemPool.getActiveCount(), 0);
  const g2 = Gem.spawn(70, 80, 5);
  assert.strictEqual(g2, g1, 'gemPool must recycle released Gem instance');
  gemPool.releaseAll();
});

test('8. Bug #7: Segment-circle CCD prevents fast boss projectile tunneling through player hitbox', () => {
  // Pure math test: projectile jumps from y=300 to y=500 across player at (200, 400) with radius 18
  assert.strictEqual(segmentCircleIntersects(200, 300, 200, 500, 200, 400, 18), true);
  assert.strictEqual(segmentCircleIntersects(200, 300, 200, 500, 260, 400, 18), false);

  // Full Game.updateEnemies integration test: fast projectile leaps completely past player in 1 frame
  const game = getGame();
  game.width = 400;
  game.height = 800;
  game.player.x = 200;
  game.player.y = 400;
  game.player.radius = 14;
  game.player.hp = 100;
  game.player.maxHp = 100;
  game.player.shield = 0;
  game.player.invulnerableTimer = 0;
  game.player.phaseTimer = 0;
  game.player.upgrades.drones = 0;
  game.enemies = [];
  game.clearPlayerBullets();
  enemyProjectilePool.releaseAll();

  // Start at y=350 with vy=100 -> after 1 frame lands at y=450 (distance from 400 is 50px > 18px, would tunnel without CCD!)
  const fastShot = EnemyProjectile.spawn(200, 350, Math.PI / 2, 100, 'boss_apex');
  game.enemyProjectiles = [fastShot];
  game.updateEnemies(1.0);

  assert.ok(game.player.hp < 100, `Fast boss projectile must hit player via CCD (hp=${game.player.hp})`);
  assert.strictEqual(game.enemyProjectiles.length, 0, 'Hit projectile must be removed & released');
});

test('9. Luck scales card rarity & 4-level Rare+ Pity Timer guarantees Rare+ on 5th dry level-up', () => {
  // With 74/20/5/1 base weights: at luck=1.0, mythic+epic+rare = 0.26 -> rng 0.30 is normal. At luck=3.0 (boost=1.9x), rare+ is 0.494 -> rare!
  assert.strictEqual(rollCardRarity(1.0, 0, () => 0.30), 'normal');
  assert.strictEqual(rollCardRarity(3.0, 0, () => 0.30), 'rare');

  // With rng = 0.99 (worst roll) and pityCount=3 -> normal; pityCount=4 -> guaranteed rare!
  assert.strictEqual(rollCardRarity(1.0, 3, () => 0.99), 'normal');
  assert.strictEqual(rollCardRarity(1.0, 4, () => 0.99), 'rare');

  // Integration check on Game.triggerLevelUp pity counter
  const game = getGame();
  game.state = 'PLAYING';
  game.player.upgrades = { laser: 1, fireRate: 1 };
  game.player.luck = 1.0;
  game.player.rarePityCounter = 4;
  const origRand = Math.random;
  Math.random = () => 0.99;
  try {
    game.triggerLevelUp(true);
  } finally {
    Math.random = origRand;
  }
  const rarities = (game.currentLevelChoices || []).map(c => c.rarity);
  assert.ok(rarities.includes('rare') || rarities.includes('epic'), `Pity timer must guarantee at least 1 Rare+ card (got ${rarities.join(', ')})`);
  assert.strictEqual(game.player.rarePityCounter, 0, 'Pity counter must reset to 0 after Rare+ is offered');
});

test('10. v1.8.40 Mediation adapters, Play Core In-App Update, version 1.8.40 (100) & EN/TR Playable Ad zips', () => {
  const gradle = fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8');
  const vcMatch = gradle.match(/versionCode\s+(\d+)/);
  assert.ok(vcMatch && Number(vcMatch[1]) >= 100, 'build.gradle must have versionCode >= 100');
  assert.ok(/versionName\s+"1\.8\.\d+"/.test(gradle), 'build.gradle must have valid 1.8.x versionName');
  assert.ok(gradle.includes('com.google.android.play:app-update:2.1.0'), 'Play Core In-App Update dependency missing');
  assert.ok(gradle.includes('com.google.ads.mediation:unity:'), 'Unity mediation adapter missing');
  assert.ok(gradle.includes('com.google.ads.mediation:applovin:'), 'AppLovin mediation adapter missing');
  assert.ok(gradle.includes('com.google.ads.mediation:vungle:'), 'Vungle/Liftoff mediation adapter missing');

  const mainActivity = fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/com/kaunos/neonspace/MainActivity.java'), 'utf8');
  assert.ok(mainActivity.includes('checkForFlexibleInAppUpdate'), 'MainActivity must wire Flexible In-App Update');
  assert.ok(mainActivity.includes('AppUpdateType.FLEXIBLE'), 'MainActivity must use AppUpdateType.FLEXIBLE');

  const playableHtml = fs.readFileSync(path.join(ROOT, 'playable_ad/index.html'), 'utf8');
  assert.ok(playableHtml.includes('lang'), 'Playable ad must support language detection');
  const zip1 = fs.statSync(path.join(ROOT, 'playable_ad/neon_space_playable_google_ads.zip'));
  const zip2 = fs.statSync(path.join(ROOT, 'public/neon_space_playable_google_ads.zip'));
  assert.ok(zip1.size > 5000 && zip1.size < 5 * 1024 * 1024, 'Playable ad zip size must be valid for Google Ads');
  assert.strictEqual(zip1.size, zip2.size, 'public/ and playable_ad/ zips must be identical');
});

console.log('==============================================================================');
console.log(` v1.8.40 SUITE RESULT: ${passed} passed, ${failed} failed`);
console.log('==============================================================================');
if (failed > 0) process.exit(1);
process.exit(0);
