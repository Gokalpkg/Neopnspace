import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SpatialHashGrid,
  SeededRng,
  CombatThreatEvaluator,
  DeterministicReplayBuffer
} from '../src/core-engine.js';
import {
  getCurrentIsoWeekKey,
  getWeeklyCollectionName,
  getNextWeeklyResetRemaining
} from '../src/leaderboard.js';

let passed = 0;
function test(name, fn) {
  fn();
  console.log(`✅ PASS: ${name}`);
  passed++;
}

// 1. SpatialHashGrid Zero-GC Broadphase tests
test('SpatialHashGrid inserts, queries nearby entities, and clears without leaking', () => {
  const grid = new SpatialHashGrid(360, 740, 64);
  const e1 = { id: 1, x: 100, y: 100, active: true };
  const e2 = { id: 2, x: 120, y: 115, active: true };
  const e3 = { id: 3, x: 340, y: 700, active: true };
  const eInactive = { id: 4, x: 105, y: 105, active: false };

  grid.insert(e1);
  grid.insert(e2);
  grid.insert(e3);
  grid.insert(eInactive);

  const found = [];
  grid.query(110, 110, 40, (e) => found.push(e.id));
  assert.ok(found.includes(1), 'e1 must be found');
  assert.ok(found.includes(2), 'e2 must be found');
  assert.ok(!found.includes(3), 'distant e3 must not be found');
  assert.ok(!found.includes(4), 'inactive entity must not be found');

  grid.clear();
  const afterClear = [];
  grid.query(110, 110, 40, (e) => afterClear.push(e.id));
  assert.equal(afterClear.length, 0, 'grid must be empty after clear()');
});

// 2. SeededRng Determinism & Serialization (Anti-Reroll)
test('SeededRng produces identical sequence from same seed and survives serialize/deserialize', () => {
  const rng1 = new SeededRng(123456789);
  const rng2 = new SeededRng(123456789);
  for (let i = 0; i < 10; i++) {
    assert.equal(rng1.next(), rng2.next());
  }
  const savedState = rng1.serialize();
  const restored = SeededRng.deserialize(savedState);
  for (let i = 0; i < 10; i++) {
    assert.equal(rng1.next(), restored.next());
  }
});

// 3. CombatThreatEvaluator tension & 24-bullet cap guard
test('CombatThreatEvaluator computes tension in [0,100] and enforces bullet cap', () => {
  const calm = CombatThreatEvaluator.evaluateTension({
    enemyCount: 5, enemyBulletCount: 0, nearbyEnemies: 0, hpRatio: 1, shieldRatio: 1, dpsRatio: 1.5
  });
  assert.ok(calm < 30, `Expected calm tension < 30, got ${calm}`);

  const critical = CombatThreatEvaluator.evaluateTension({
    enemyCount: 55, enemyBulletCount: 22, nearbyEnemies: 5, hpRatio: 0.2, shieldRatio: 0, dpsRatio: 0.8
  });
  assert.ok(critical > 85, `Expected critical tension > 85, got ${critical}`);

  assert.equal(CombatThreatEvaluator.canSpawnEnemyBullet(24, 50), false, 'Hard cap at 24 bullets');
  assert.equal(CombatThreatEvaluator.canSpawnEnemyBullet(18, 90), false, 'Mercy throttle above 85 tension');
  assert.equal(CombatThreatEvaluator.canSpawnEnemyBullet(10, 50), true, 'Normal bullet spawn allowed');
});

// 4. DeterministicReplayBuffer ring buffer
test('DeterministicReplayBuffer retains strictly last N events in FIFO order', () => {
  const buf = new DeterministicReplayBuffer(3);
  buf.push({ ev: 'A' });
  buf.push({ ev: 'B' });
  buf.push({ ev: 'C' });
  buf.push({ ev: 'D' });
  const arr = buf.toArray();
  assert.equal(arr.length, 3);
  assert.deepEqual(arr.map((x) => x.ev), ['B', 'C', 'D']);
});

// 5. Weekly Leaderboard ISO Week Partitioning & Countdown
test('Leaderboard weekly partitioning and UTC Monday countdown work accurately', () => {
  const sampleDate = new Date('2026-12-15T19:00:00Z'); // Tuesday UTC
  const wk = getCurrentIsoWeekKey(sampleDate);
  assert.match(wk, /^2026_W\d{2}$/);
  assert.equal(getWeeklyCollectionName('storm', sampleDate), `leaderboard_weekly_storm_${wk}`);
  assert.equal(getWeeklyCollectionName('campaign', sampleDate), `leaderboard_weekly_campaign_${wk}`);

  const rem = getNextWeeklyResetRemaining(sampleDate);
  assert.equal(rem.weekKey, wk);
  assert.equal(rem.days, 5); // Tue 19:00 -> Mon 00:00 is 5d 5h
  assert.equal(rem.hours, 5);
  assert.equal(rem.minutes, 0);
});

// 6. Brand Harmonization & ASO Multi-Language Compliance
test('Native manifests and index.html use harmonized Neon Space Survivor brand', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const stringsXml = fs.readFileSync(path.join(root, 'android/app/src/main/res/values/strings.xml'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const aso = fs.readFileSync(path.join(root, 'ASO_METINLERI_NEONSPACE.txt'), 'utf8');

  assert.ok(stringsXml.includes('<string name="app_name">Neon Space Survivor</string>'));
  assert.ok(!stringsXml.includes('Galaxy Survivor'));
  assert.ok(indexHtml.includes('<title>Neon Space Survivor</title>'));

  // Check all 6 locales present in ASO
  for (const tag of ['[TÜRKÇE', '[ENGLISH', '[DEUTSCH', '[FRANÇAIS', '[日本語', '[简体中文']) {
    assert.ok(aso.includes(tag), `ASO missing locale section: ${tag}`);
  }
});

console.log(`\n🎉 ALL ${passed} MASTER SPEC VERIFICATION TESTS PASSED!`);
