// =======================================================================
// NEON SPACE SURVIVOR - CORE ENGINE MODULES (AI AGENT MASTER SPEC)
// 1. SpatialHashGrid (Zero-GC 2D Broadphase Collision for 360x740 viewport)
// 2. SeededRng (Mulberry32 deterministic RNG - Anti-Reroll & Replay)
// 3. CombatThreatEvaluator (0..100 Flow-Zone Tension & Bullet Cap Guard)
// 4. DeterministicReplayBuffer (20-event ring buffer for diagnostics)
// =======================================================================

/**
 * 360x740 sanal viewport için 0-GC, düz dizili 2D Spatial Hash.
 * Her kare başında clear() sadece Int32Array sıfırlar, heap tahsisatı yapmaz.
 */
export class SpatialHashGrid {
  constructor(width = 360, height = 740, cellSize = 64) {
    this.width = width;
    this.height = height;
    this.cellSize = cellSize;
    this.cols = Math.ceil(width / cellSize);
    this.rows = Math.ceil(height / cellSize);
    const total = this.cols * this.rows;
    this.buckets = Array.from({ length: total }, () => []);
    this.counts = new Int32Array(total);
  }

  clear() {
    this.counts.fill(0);
  }

  insert(entity) {
    if (!entity || entity.active === false) return;
    const cx = Math.max(0, Math.min(this.cols - 1, (entity.x / this.cellSize) | 0));
    const cy = Math.max(0, Math.min(this.rows - 1, (entity.y / this.cellSize) | 0));
    const idx = cy * this.cols + cx;
    const c = this.counts[idx]++;
    this.buckets[idx][c] = entity;
  }

  /**
   * (x, y) etrafındaki radius yarıçaplı hücrelerdeki aktif nesneleri visitor'a iletir (0 dizi tahsisi).
   */
  query(x, y, radius, visitor) {
    const minX = Math.max(0, ((x - radius) / this.cellSize) | 0);
    const maxX = Math.min(this.cols - 1, ((x + radius) / this.cellSize) | 0);
    const minY = Math.max(0, ((y - radius) / this.cellSize) | 0);
    const maxY = Math.min(this.rows - 1, ((y + radius) / this.cellSize) | 0);

    for (let cy = minY; cy <= maxY; cy++) {
      const rowOffset = cy * this.cols;
      for (let cx = minX; cx <= maxX; cx++) {
        const idx = rowOffset + cx;
        const len = this.counts[idx];
        const bucket = this.buckets[idx];
        for (let i = 0; i < len; i++) {
          const item = bucket[i];
          if (item && item.active !== false) {
            visitor(item);
          }
        }
      }
    }
  }
}

/**
 * Force-close kart reroll hilesini önleyen, durumu tek 32-bit int olarak kaydedilebilir Mulberry32 RNG.
 */
export class SeededRng {
  constructor(seed = 0x9e3779b9) {
    this.state = (seed >>> 0) || 0x9e3779b9;
  }

  next() {
    let t = (this.state = (this.state + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(min, maxInclusive) {
    if (maxInclusive <= min) return min;
    return min + Math.floor(this.next() * (maxInclusive - min + 1));
  }

  serialize() {
    return this.state >>> 0;
  }

  static deserialize(state) {
    return new SeededRng(state);
  }
}

/**
 * Anlık çatışma baskısını 0..100 arası gerilim skoruna çeviren 0-GC değerlendirici.
 *  < 30  : Çok sakin -> Ek sürü/hızlı grup tetikle
 * 30..75 : İdeal akış (Flow Zone)
 *  > 75  : Kritik baskı -> Mercy penceresi (mermi spawn kısıtla, savunma kartı ağırlığı artır)
 */
export class CombatThreatEvaluator {
  static MAX_ENEMY_BULLETS = 24;

  static evaluateTension(snapshot) {
    const enemyCount = Math.max(0, snapshot.enemyCount || 0);
    const enemyBulletCount = Math.max(0, snapshot.enemyBulletCount || 0);
    const nearbyEnemies = Math.max(0, snapshot.nearbyEnemies || 0);
    const hpRatio = Math.max(0, Math.min(1, snapshot.hpRatio ?? 1));
    const shieldRatio = Math.max(0, Math.min(1, snapshot.shieldRatio ?? 1));
    const dpsRatio = Math.max(0, snapshot.dpsRatio ?? 1);

    const crowdScore = Math.min(35, (enemyCount / 60) * 35);
    const bulletScore = Math.min(30, (enemyBulletCount / CombatThreatEvaluator.MAX_ENEMY_BULLETS) * 30);
    const surroundPenalty = Math.min(25, nearbyEnemies * 5);
    const survivalStress = (1 - hpRatio) * 20 + (shieldRatio <= 0 ? 10 : 0);
    const powerRelief = dpsRatio > 1.3 ? -12 : 0;

    return Math.max(0, Math.min(100, crowdScore + bulletScore + surroundPenalty + survivalStress + powerRelief));
  }

  static canSpawnEnemyBullet(activeBullets, tension) {
    if (activeBullets >= CombatThreatEvaluator.MAX_ENEMY_BULLETS) return false;
    if (tension > 85 && activeBullets >= 16) return false;
    return true;
  }
}

/**
 * Son 20 kritik olayın (dalga, kart seçimi, rngState, düşman/mermi sayısı) halka tamponu.
 * Crashlytics / Analytics hata teşhisinde deterministik replay özeti üretir.
 */
export class DeterministicReplayBuffer {
  constructor(capacity = 20) {
    this.capacity = capacity;
    this.buffer = new Array(capacity);
    this.head = 0;
    this.size = 0;
  }

  push(event) {
    this.buffer[this.head] = { t: Date.now(), ...event };
    this.head = (this.head + 1) % this.capacity;
    if (this.size < this.capacity) this.size++;
  }

  toArray() {
    const out = new Array(this.size);
    const start = this.size === this.capacity ? this.head : 0;
    for (let i = 0; i < this.size; i++) {
      out[i] = this.buffer[(start + i) % this.capacity];
    }
    return out;
  }

  toCompactJson() {
    return JSON.stringify(this.toArray());
  }
}
