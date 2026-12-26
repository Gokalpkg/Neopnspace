// =======================================================================
// NEON SPACE SURVIVOR - NESNE HAVUZU YÖNETİCİSİ (POOL MANAGER)
// Anayasa & Mimari Standart: Supercell / Habby - Zero GC Churn Zırhı
// Heap üzerinde nesne tahsisatını (garbage collection pause) sıfıra indirir.
// =======================================================================

// 1. KRİSTAL / XP HAVUZU (120 KAPASİTE)
export class GemPool {
  constructor(capacity = 120) {
    this.capacity = capacity;
    this.pool = [];
    this.initialized = false;
    this.GemClass = null;
  }

  init(GemClass) {
    if (this.initialized) return;
    this.GemClass = GemClass;
    this.pool = new Array(this.capacity);
    for (let i = 0; i < this.capacity; i++) {
      const g = new GemClass(0, 0, 1, true);
      g.active = false;
      g.toRemove = true;
      this.pool[i] = g;
    }
    this.initialized = true;
  }

  acquire(x = 0, y = 0, value = 1) {
    if (!this.initialized && this.GemClass) {
      this.init(this.GemClass);
    }
    if (this.pool && this.pool.length > 0) {
      for (let i = 0; i < this.pool.length; i++) {
        const g = this.pool[i];
        if (g && !g.active) {
          g.active = true;
          g.reset(x, y, value);
          return g;
        }
      }
      // Havuz tamamen doluysa ekranda var olan bir nesneyi klonlayıp bozmak yerine
      // havuzu dinamik olarak 1 adet genişletip güvenle döndürür (çift referans & ışınlanma bugını önler)
      if (this.GemClass) {
        const g = new this.GemClass(x, y, value, true);
        g.active = true;
        this.pool.push(g);
        this.capacity = this.pool.length;
        return g;
      }
    }
    if (this.GemClass) {
      return new this.GemClass(x, y, value, true);
    }
    return { active: true, x, y, value, toRemove: false };
  }

  release(gem) {
    if (!gem) return;
    gem.active = false;
    gem.toRemove = true;
  }

  releaseAll() {
    for (let i = 0; i < this.pool.length; i++) {
      const g = this.pool[i];
      if (g) {
        g.active = false;
        g.toRemove = true;
      }
    }
  }

  getActiveCount() {
    let count = 0;
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i] && this.pool[i].active) count++;
    }
    return count;
  }

  forEachActive(fn) {
    for (let i = 0; i < this.pool.length; i++) {
      const g = this.pool[i];
      if (g && g.active) fn(g, i);
    }
  }
}

// 2. ŞOK DALGASI HAVUZU (40 KAPASİTE)
export class ShockwavePool {
  constructor(capacity = 40) {
    this.capacity = capacity;
    this.fallbackIndex = 0;
    this.pool = new Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        radius: 10,
        maxRadius: 110,
        speed: 5.5,
        color: '#00f0ff',
        alpha: 0
      };
    }
  }

  acquire(x, y, color = '#00f0ff', maxRadius = 110) {
    for (let i = 0; i < this.capacity; i++) {
      const sw = this.pool[i];
      if (!sw.active) {
        sw.active = true;
        sw.x = x;
        sw.y = y;
        sw.radius = 10;
        sw.maxRadius = maxRadius;
        sw.speed = Math.max(5.5, maxRadius / 18);
        sw.color = color || '#00f0ff';
        sw.alpha = 0.85;
        return sw;
      }
    }
    // Havuz taşması durumunda FIFO dairesel sırayla (round-robin) en eski şok dalgasını devral
    const fallback = this.pool[this.fallbackIndex];
    this.fallbackIndex = (this.fallbackIndex + 1) % this.capacity;
    fallback.active = true;
    fallback.x = x;
    fallback.y = y;
    fallback.radius = 10;
    fallback.maxRadius = maxRadius;
    fallback.speed = Math.max(5.5, maxRadius / 18);
    fallback.color = color || '#00f0ff';
    fallback.alpha = 0.85;
    return fallback;
  }

  release(sw) {
    if (sw) sw.active = false;
  }

  releaseAll() {
    for (let i = 0; i < this.capacity; i++) {
      this.pool[i].active = false;
    }
  }

  getActiveCount() {
    let count = 0;
    for (let i = 0; i < this.capacity; i++) {
      if (this.pool[i].active) count++;
    }
    return count;
  }
}

// 3. KAYA VE ASTEROİT ENKAZI HAVUZU (24 KAPASİTE)
export class RockDebrisPool {
  constructor(capacity = 24) {
    this.capacity = capacity;
    this.fallbackIndex = 0;
    this.pool = new Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        rot: 0,
        rotSpeed: 0,
        alpha: 0,
        decay: 0.035,
        polygon: [
          { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 },
          { x: 0, y: 0 }, { x: 0, y: 0 }
        ],
        fillColor: '#334155',
        strokeColor: '#94a3b8',
        crackColor: '#38bdf8'
      };
    }
  }

  acquire(x, y, vx, vy, rot, rotSpeed, alpha, decay, template, chunkR, fillColor, strokeColor, crackColor) {
    for (let i = 0; i < this.capacity; i++) {
      const rk = this.pool[i];
      if (!rk.active) {
        return this._setupDebris(rk, x, y, vx, vy, rot, rotSpeed, alpha, decay, template, chunkR, fillColor, strokeColor, crackColor);
      }
    }
    const fallback = this.pool[this.fallbackIndex];
    this.fallbackIndex = (this.fallbackIndex + 1) % this.capacity;
    return this._setupDebris(fallback, x, y, vx, vy, rot, rotSpeed, alpha, decay, template, chunkR, fillColor, strokeColor, crackColor);
  }

  _setupDebris(rk, x, y, vx, vy, rot, rotSpeed, alpha, decay, template, chunkR, fillColor, strokeColor, crackColor) {
    rk.active = true;
    rk.x = x;
    rk.y = y;
    rk.vx = vx;
    rk.vy = vy;
    rk.rot = rot;
    rk.rotSpeed = rotSpeed;
    rk.alpha = alpha;
    rk.decay = decay;
    rk.fillColor = fillColor;
    rk.strokeColor = strokeColor;
    rk.crackColor = crackColor;

    if (template) {
      if (!rk.polygon || rk.polygon.length < template.length) {
        rk.polygon = new Array(template.length);
        for (let j = 0; j < template.length; j++) rk.polygon[j] = { x: 0, y: 0 };
      }
      for (let j = 0; j < template.length; j++) {
        if (!rk.polygon[j]) rk.polygon[j] = { x: 0, y: 0 };
        rk.polygon[j].x = template[j].x * chunkR;
        rk.polygon[j].y = template[j].y * chunkR;
      }
      rk.polygon.length = template.length;
    }
    return rk;
  }

  release(rk) {
    if (rk) rk.active = false;
  }

  releaseAll() {
    for (let i = 0; i < this.capacity; i++) {
      this.pool[i].active = false;
    }
  }

  getActiveCount() {
    let count = 0;
    for (let i = 0; i < this.capacity; i++) {
      if (this.pool[i].active) count++;
    }
    return count;
  }
}

// 4. PATLAMA ATEŞ TOPU HAVUZU (16 KAPASİTE)
export class BlastFireballPool {
  constructor(capacity = 16) {
    this.capacity = capacity;
    this.fallbackIndex = 0;
    this.pool = new Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        radius: 0,
        maxRadius: 0,
        growSpeed: 0,
        alpha: 0,
        decay: 0.05,
        isBomb: false,
        colorCore: '#ffffff',
        colorMid: '#ff5500',
        colorOuter: '#ff0055',
        rot: 0
      };
    }
  }

  // Sıfır GC: Nesne tahsisatı oluşturmadan hem skaler hem konfigürasyon objesi kabul eder
  acquire(xOrCfg, y, radius, maxRadius, growSpeed, alpha = 1.0, decay = 0.05, isBomb = false, colorCore = '#ffffff', colorMid = '#ff5500', colorOuter = '#ff0055') {
    for (let i = 0; i < this.capacity; i++) {
      const b = this.pool[i];
      if (!b.active) {
        return this._setupFireball(b, xOrCfg, y, radius, maxRadius, growSpeed, alpha, decay, isBomb, colorCore, colorMid, colorOuter);
      }
    }
    const fallback = this.pool[this.fallbackIndex];
    this.fallbackIndex = (this.fallbackIndex + 1) % this.capacity;
    return this._setupFireball(fallback, xOrCfg, y, radius, maxRadius, growSpeed, alpha, decay, isBomb, colorCore, colorMid, colorOuter);
  }

  _setupFireball(b, xOrCfg, y, radius, maxRadius, growSpeed, alpha, decay, isBomb, colorCore, colorMid, colorOuter) {
    b.active = true;
    b.rot = 0;
    if (typeof xOrCfg === 'object' && xOrCfg !== null) {
      b.x = xOrCfg.x;
      b.y = xOrCfg.y;
      b.radius = xOrCfg.radius;
      b.maxRadius = xOrCfg.maxRadius;
      b.growSpeed = xOrCfg.growSpeed;
      b.alpha = xOrCfg.alpha ?? 1.0;
      b.decay = xOrCfg.decay ?? 0.05;
      b.isBomb = !!xOrCfg.isBomb;
      b.colorCore = xOrCfg.colorCore || '#ffffff';
      b.colorMid = xOrCfg.colorMid || '#ff5500';
      b.colorOuter = xOrCfg.colorOuter || '#ff0055';
    } else {
      b.x = xOrCfg;
      b.y = y;
      b.radius = radius;
      b.maxRadius = maxRadius;
      b.growSpeed = growSpeed;
      b.alpha = alpha ?? 1.0;
      b.decay = decay ?? 0.05;
      b.isBomb = !!isBomb;
      b.colorCore = colorCore || '#ffffff';
      b.colorMid = colorMid || '#ff5500';
      b.colorOuter = colorOuter || '#ff0055';
    }
    return b;
  }

  release(b) {
    if (b) b.active = false;
  }

  releaseAll() {
    for (let i = 0; i < this.capacity; i++) {
      this.pool[i].active = false;
    }
  }

  getActiveCount() {
    let count = 0;
    for (let i = 0; i < this.capacity; i++) {
      if (this.pool[i].active) count++;
    }
    return count;
  }
}

// 5. ENKAZ PARÇASI / SHARD HAVUZU (80 KAPASİTE - 120 FPS OPTİMİZE)
export class ParticleDebrisPool {
  constructor(capacity = 80) {
    this.capacity = capacity;
    this.fallbackIndex = 0;
    this.pool = new Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        color: '#ff0055',
        alpha: 0,
        decay: 0.05,
        rot: 0,
        rotSpeed: 0,
        shapeType: 0
      };
    }
  }

  acquire(x, y, vx, vy, size, color, alpha = 1, decay = 0.05, rot = 0, rotSpeed = 0, shapeType = 0) {
    for (let i = 0; i < this.capacity; i++) {
      const p = this.pool[i];
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.size = size;
        p.color = color;
        p.alpha = alpha;
        p.decay = decay;
        p.rot = rot;
        p.rotSpeed = rotSpeed;
        p.shapeType = shapeType;
        return p;
      }
    }
    const fallback = this.pool[this.fallbackIndex];
    this.fallbackIndex = (this.fallbackIndex + 1) % this.capacity;
    fallback.active = true;
    fallback.x = x;
    fallback.y = y;
    fallback.vx = vx;
    fallback.vy = vy;
    fallback.size = size;
    fallback.color = color;
    fallback.alpha = alpha;
    fallback.decay = decay;
    fallback.rot = rot;
    fallback.rotSpeed = rotSpeed;
    fallback.shapeType = shapeType;
    return fallback;
  }

  release(p) {
    if (p) p.active = false;
  }

  releaseAll() {
    for (let i = 0; i < this.capacity; i++) {
      this.pool[i].active = false;
    }
  }

  getActiveCount() {
    let count = 0;
    for (let i = 0; i < this.capacity; i++) {
      if (this.pool[i].active) count++;
    }
    return count;
  }
}

// 6. MİKRO PARAZİT / KOZMİK SÜRÜ HAVUZU (35 KAPASİTE, 0 GC)
export class SwarmerPool {
  constructor(capacity = 35) {
    this.capacity = capacity;
    this.pool = [];
    this.initialized = false;
    this.EnemyClass = null;
    this.fallbackIndex = 0;
  }

  init(EnemyClass) {
    if (this.initialized) return;
    this.EnemyClass = EnemyClass;
    this.pool = new Array(this.capacity);
    for (let i = 0; i < this.capacity; i++) {
      const e = new EnemyClass(0, -100, 'cosmic_swarmer', 1, 1);
      e.active = false;
      e.toRemove = true;
      this.pool[i] = e;
    }
    this.initialized = true;
  }

  acquire(x, y, waveMult = 1, speedMult = 1) {
    if (!this.initialized && this.EnemyClass) {
      this.init(this.EnemyClass);
    }
    if (this.pool && this.pool.length > 0) {
      for (let i = 0; i < this.pool.length; i++) {
        const e = this.pool[i];
        if (e && (!e.active || e.toRemove)) {
          e.active = true;
          e.toRemove = false;
          e.x = x;
          e.y = y;
          e.type = 'cosmic_swarmer';
          e.radius = 9;
          e.hp = 1;
          e.maxHp = 1;
          e.speedY = (2.2 + Math.random() * 0.8) * speedMult;
          e.speedX = (Math.random() - 0.5) * 1.4 * speedMult;
          e.sineFreq = 0.08 + Math.random() * 0.04;
          e.sineAmp = 2.4;
          e.time = Math.random() * 100;
          e.color = '#ff0077';
          e.isSwarmer = true;
          e.hitFlash = 0;
          e.score = 15;
          e._deathHandled = false;
          e._ballooning = false;
          e._balloonDone = true;
          e.maxDamagePerHitRatio = 1.0;
          e.barrierHit = false;
          e.frozen = 0;
          e.slowTimer = 0;
          e.cryoSlowTimer = 0;
          e.cryoSlowRatio = 0.35;
          e.shatteredByCryo = false;
          e.cryoFreeze = false;
          e.freezeTimer = 0;
          e.poisonTimer = 0;
          e.plasmaBurnTimer = 0;
          e.isPrimedForDomino = false;
          e.isChampion = false;
          e.affix = null;
          e.rot = 0;
          e.kbVx = 0;
          e.kbVy = 0;
          e.knockX = 0;
          e.knockY = 0;
          e.hitTremor = 0;
          e.hordeFormation = null;
          e.enteredScreen = false;
          e.pincerSide = 0;
          e.pincerAge = 0;
          e.pincerCurveX = 0;
          e.pincerMaxSpeedY = 0;
          e.lifeTimer = 0;
          e.isRetreating = false;
          e.shootTimer = 99999;
          return e;
        }
      }
      if (this.pool.length < 80 && this.EnemyClass) {
        const fallback = new this.EnemyClass(x, y, 'cosmic_swarmer', waveMult, speedMult);
        fallback.active = true;
        fallback.toRemove = false;
        this.pool.push(fallback);
        this.capacity = this.pool.length;
        return fallback;
      }
      this.fallbackIndex = (this.fallbackIndex || 0) % this.pool.length;
      const recycled = this.pool[this.fallbackIndex++];
      if (recycled) {
        recycled.active = true;
        recycled.toRemove = false;
        recycled.x = x;
        recycled.y = y;
        recycled.hp = 1;
        recycled.maxHp = 1;
        recycled.score = 15;
        recycled._deathHandled = false;
        recycled._ballooning = false;
        recycled._balloonDone = true;
        recycled.hitFlash = 0;
        recycled.time = Math.random() * 100;
        recycled.kbVx = 0;
        recycled.kbVy = 0;
        recycled.knockX = 0;
        recycled.knockY = 0;
        recycled.hitTremor = 0;
        recycled.hordeFormation = null;
        recycled.enteredScreen = false;
        recycled.pincerSide = 0;
        recycled.pincerAge = 0;
        recycled.pincerCurveX = 0;
        recycled.pincerMaxSpeedY = 0;
        recycled.lifeTimer = 0;
        recycled.isRetreating = false;
        recycled.shootTimer = 99999;
        return recycled;
      }
    }
    if (this.EnemyClass) {
      return new this.EnemyClass(x, y, 'cosmic_swarmer', waveMult, speedMult);
    }
    return { active: true, toRemove: false, x, y, hp: 1, maxHp: 1, radius: 9, isSwarmer: true };
  }

  release(e) {
    if (e) {
      e.active = false;
      e.toRemove = true;
    }
  }

  releaseAll() {
    for (let i = 0; i < this.pool.length; i++) {
      const e = this.pool[i];
      if (e) {
        e.active = false;
        e.toRemove = true;
      }
    }
  }

  getActiveCount() {
    let count = 0;
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i] && this.pool[i].active && !this.pool[i].toRemove) count++;
    }
    return count;
  }
}

// 7. DÜŞMAN MERMİSİ HAVUZU (120 KAPASİTE, 0 GC)
export class EnemyProjectilePool {
  constructor(capacity = 120) {
    this.capacity = capacity;
    this.fallbackIndex = 0;
    this.EnemyProjectileClass = null;
    this.initialized = false;
    this.pool = new Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.pool[i] = this._createDefaultProjectile();
    }
  }

  _createDefaultProjectile() {
    return {
      active: false,
      toRemove: true,
      x: 0,
      y: 0,
      angle: 0,
      vx: 0,
      vy: 0,
      radius: 4,
      sourceType: 'projectile',
      color: null,
      isLaser: false,
      isRageSalvo: false,
      reset(x, y, angle, speed, sourceType = null) {
        this.active = true;
        this.toRemove = false;
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.radius = 4;
        this.sourceType = sourceType || 'projectile';
        this.color = null;
        this.isLaser = false;
        this.isRageSalvo = false;
      }
    };
  }

  init(EnemyProjectileClass) {
    if (!EnemyProjectileClass || this.EnemyProjectileClass === EnemyProjectileClass) return;
    this.EnemyProjectileClass = EnemyProjectileClass;
    this.pool = new Array(this.capacity);
    for (let i = 0; i < this.capacity; i++) {
      const p = new EnemyProjectileClass(0, -100, 0, 0, 'projectile', true);
      p.active = false;
      p.toRemove = true;
      this.pool[i] = p;
    }
    this.initialized = true;
  }

  acquire(x, y, angle, speed, sourceType = null) {
    if (!this.initialized && this.EnemyProjectileClass) {
      this.init(this.EnemyProjectileClass);
    }
    if (this.pool && this.pool.length > 0) {
      for (let i = 0; i < this.pool.length; i++) {
        const ep = this.pool[i];
        if (ep && (!ep.active || ep.toRemove)) {
          ep.active = true;
          ep.toRemove = false;
          if (typeof ep.reset === 'function') {
            ep.reset(x, y, angle, speed, sourceType);
          } else {
            ep.x = x;
            ep.y = y;
            ep.angle = angle;
            ep.vx = Math.cos(angle) * speed;
            ep.vy = Math.sin(angle) * speed;
            ep.radius = 4;
            ep.sourceType = sourceType || 'projectile';
            ep.color = null;
            ep.isLaser = false;
            ep.isRageSalvo = false;
          }
          return ep;
        }
      }
      if (this.pool.length < 180) {
        const fallback = this.EnemyProjectileClass
          ? new this.EnemyProjectileClass(x, y, angle, speed, sourceType, true)
          : this._createDefaultProjectile();
        fallback.active = true;
        fallback.toRemove = false;
        if (typeof fallback.reset === 'function') {
          fallback.reset(x, y, angle, speed, sourceType);
        }
        this.pool.push(fallback);
        this.capacity = this.pool.length;
        return fallback;
      }
      this.fallbackIndex = (this.fallbackIndex || 0) % this.pool.length;
      const recycled = this.pool[this.fallbackIndex++];
      if (recycled) {
        recycled.active = true;
        recycled.toRemove = false;
        if (typeof recycled.reset === 'function') {
          recycled.reset(x, y, angle, speed, sourceType);
        } else {
          recycled.x = x;
          recycled.y = y;
          recycled.angle = angle;
          recycled.vx = Math.cos(angle) * speed;
          recycled.vy = Math.sin(angle) * speed;
          recycled.radius = 4;
          recycled.sourceType = sourceType || 'projectile';
          recycled.color = null;
          recycled.isLaser = false;
          recycled.isRageSalvo = false;
        }
        return recycled;
      }
    }
    const def = this._createDefaultProjectile();
    def.reset(x, y, angle, speed, sourceType);
    return def;
  }

  release(ep) {
    if (ep) {
      ep.active = false;
      ep.toRemove = true;
    }
  }

  releaseAll() {
    for (let i = 0; i < this.pool.length; i++) {
      const ep = this.pool[i];
      if (ep) {
        ep.active = false;
        ep.toRemove = true;
      }
    }
  }

  getActiveCount() {
    let count = 0;
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i] && this.pool[i].active && !this.pool[i].toRemove) count++;
    }
    return count;
  }
}

// 8. OYUNCU MERMİ HAVUZU (250 KAPASİTE, 0 GC)
export class PlayerBulletPool {
  constructor(capacity = 250) {
    this.capacity = capacity;
    this.fallbackIndex = 0;
    this.pool = new Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.pool[i] = this._createDefaultBullet();
    }
  }

  _createDefaultBullet() {
    return {
      active: false,
      toRemove: true,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      damage: 0,
      radius: 4,
      w: 4,
      h: 12,
      color: '#00f0ff',
      isPiercing: false,
      piercing: false,
      pierce: 0,
      penetrations: 0,
      isCrit: false,
      crit: false,
      isDroneShot: false,
      isWingmanBullet: false,
      isVortex: false,
      isScythe: false,
      traveled: 0,
      maxRange: 820,
      isSineWave: false,
      sinePhase: 0,
      sineAmp: 0,
      baseX: 0,
      isVortexOrb: false,
      isGravitySlug: false,
      isSplash: false,
      isSolarFlare: false,
      splashRadius: 0,
      splashMul: 0,
      isPoison: false,
      isAcidDrill: false,
      isHeavyBeam: false,
      isShotgunPellet: false,
      isChronoSlug: false,
      isChakram: false,
      isHyperPlasma: false,
      plasmaBurnTimer: 0,
      mirrorBounced: false,
      isRicochet: false,
      bouncesLeft: 0,
      isLaneClear: false,
      isCryoShard: false,
      cryoSlowRatio: 0,
      shatterCount: 0,
      isAbsoluteZero: false,
      isBlizzardVolley: false,
      isCryoSplinter: false,
      isMissile: false,
      isEvo: false,
      isCluster: false,
      isSupernova: false,
      isIonStorm: false,
      isRailgun: false,
      prevX: undefined,
      prevY: undefined,
      _justSpawned: false,
      fromPlayer: false,
      hitEnemies: null
    };
  }

  acquire(props) {
    let b = null;
    for (let i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active || this.pool[i].toRemove) {
        b = this.pool[i];
        break;
      }
    }
    if (!b) {
      if (this.pool.length < 350) {
        b = this._createDefaultBullet();
        this.pool.push(b);
        this.capacity = this.pool.length;
      } else {
        this.fallbackIndex = (this.fallbackIndex || 0) % this.pool.length;
        b = this.pool[this.fallbackIndex++];
      }
    }

    // Reset default properties
    b.active = true;
    b.toRemove = false;
    b.x = 0;
    b.y = 0;
    b.vx = 0;
    b.vy = 0;
    b.damage = 0;
    b.radius = 4;
    b.w = 4;
    b.h = 12;
    b.color = '#00f0ff';
    b.isPiercing = false;
    b.piercing = false;
    b.pierce = 0;
    b.penetrations = 0;
    b.isCrit = false;
    b.crit = false;
    b.isDroneShot = false;
    b.isWingmanBullet = false;
    b.isVortex = false;
    b.isScythe = false;
    b.traveled = 0;
    b.maxRange = 820;
    b.isSineWave = false;
    b.sinePhase = 0;
    b.sineAmp = 0;
    b.baseX = 0;
    b.isVortexOrb = false;
    b.isGravitySlug = false;
    b.isSplash = false;
    b.isSolarFlare = false;
    b.splashRadius = 0;
    b.splashMul = 0;
    b.isPoison = false;
    b.isAcidDrill = false;
    b.isHeavyBeam = false;
    b.isShotgunPellet = false;
    b.isChronoSlug = false;
    b.isChakram = false;
    b.isHyperPlasma = false;
    b.plasmaBurnTimer = 0;
    b.mirrorBounced = false;
    b.isRicochet = false;
    b.bouncesLeft = 0;
    b.isLaneClear = false;
    b.isMine = false;
    b.poisonMul = 0;
    b.poisonTime = 0;
    b.isCryoShard = false;
    b.cryoSlowRatio = 0;
    b.shatterCount = 0;
    b.isAbsoluteZero = false;
    b.isBlizzardVolley = false;
    b.isCryoSplinter = false;
    b.isMissile = false;
    b.isEvo = false;
    b.isCluster = false;
    b.isSupernova = false;
    b.isIonStorm = false;
    b.isRailgun = false;
    b.prevX = undefined;
    b.prevY = undefined;
    b._justSpawned = false;
    b.fromPlayer = false;
    b._burnSpawned = false;
    b._wellSpawned = false;
    b._laneCleared = false;
    b._critPreApplied = false;
    if (b.hitEnemies) {
      b.hitEnemies.clear();
    } else {
      b.hitEnemies = null;
    }
    if (b._hitBarrels) {
      b._hitBarrels.clear();
    } else {
      b._hitBarrels = null;
    }

    // Apply props
    if (props) {
      Object.assign(b, props);
    }
    return b;
  }

  release(b) {
    if (b) {
      b.active = false;
      b.toRemove = true;
      if (b.hitEnemies) b.hitEnemies.clear();
      if (b._hitBarrels) b._hitBarrels.clear();
    }
  }

  releaseAll() {
    for (let i = 0; i < this.pool.length; i++) {
      const b = this.pool[i];
      if (b) {
        b.active = false;
        b.toRemove = true;
        if (b.hitEnemies) b.hitEnemies.clear();
        if (b._hitBarrels) b._hitBarrels.clear();
      }
    }
  }

  getActiveCount() {
    let count = 0;
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i] && this.pool[i].active && !this.pool[i].toRemove) count++;
    }
    return count;
  }
}

// DİNAMİK EKRANLI SIFIR-GC UZAMSAL HASH IZGARASI (SPATIAL HASH GRID)
export class SpatialHashGrid {
  constructor(width = 390, height = 844, cellSize = 48, maxEntities = 512) {
    this.cellSize = Math.max(16, cellSize | 0);
    this.invCell = 1 / this.cellSize;
    this.maxEntities = Math.max(64, maxEntities | 0);
    this.next = new Int32Array(this.maxEntities);
    this.cols = 0;
    this.rows = 0;
    this.head = new Int32Array(0);
    this.resize(width, height);
  }

  resize(width, height) {
    const safeW = Math.max(320, Number(width) || 390);
    const safeH = Math.max(480, Number(height) || 844);
    const nextCols = Math.ceil(safeW * this.invCell) + 2;
    const nextRows = Math.ceil(safeH * this.invCell) + 2;
    if (nextCols !== this.cols || nextRows !== this.rows || this.head.length !== nextCols * nextRows) {
      this.cols = nextCols;
      this.rows = nextRows;
      this.head = new Int32Array(this.cols * this.rows);
    }
    this.clear();
  }

  clear() {
    this.head.fill(-1);
  }

  insert(id, x, y) {
    if (id < 0) return;
    if (id >= this.maxEntities) {
      const nextCap = Math.max(id + 64, this.maxEntities * 2);
      const grown = new Int32Array(nextCap);
      grown.set(this.next);
      this.next = grown;
      this.maxEntities = nextCap;
    }
    let cx = (x * this.invCell) | 0;
    let cy = (y * this.invCell) | 0;
    if (cx < 0) cx = 0;
    else if (cx >= this.cols) cx = this.cols - 1;
    if (cy < 0) cy = 0;
    else if (cy >= this.rows) cy = this.rows - 1;
    const cell = cy * this.cols + cx;
    this.next[id] = this.head[cell];
    this.head[cell] = id;
  }

  query(x, y, radius, callback) {
    const r = Math.max(0, Number(radius) || 0);
    let minX = ((x - r) * this.invCell) | 0;
    let maxX = ((x + r) * this.invCell) | 0;
    let minY = ((y - r) * this.invCell) | 0;
    let maxY = ((y + r) * this.invCell) | 0;
    if (minX < 0) minX = 0;
    if (maxX >= this.cols) maxX = this.cols - 1;
    if (minY < 0) minY = 0;
    if (maxY >= this.rows) maxY = this.rows - 1;
    for (let cy = minY; cy <= maxY; cy++) {
      const row = cy * this.cols;
      for (let cx = minX; cx <= maxX; cx++) {
        let id = this.head[row + cx];
        while (id !== -1) {
          if (callback(id) === false) return;
          id = this.next[id];
        }
      }
    }
  }
}

// TEKİL NESNE HAVUZU ÖRNEKLERİ (SINGLETON INSTANCES)
export const gemPool = new GemPool(120);
export const shockwavePool = new ShockwavePool(40);
export const rockDebrisPool = new RockDebrisPool(24);
export const blastFireballPool = new BlastFireballPool(16);
export const particleDebrisPool = new ParticleDebrisPool(80);
export const swarmerPool = new SwarmerPool(45);
export const enemyProjectilePool = new EnemyProjectilePool(120);
export const playerBulletPool = new PlayerBulletPool(250);

// ÇATI YÖNETİCİ NESNESİ
export const PoolManager = {
  gemPool,
  shockwavePool,
  rockDebrisPool,
  blastFireballPool,
  particleDebrisPool,
  swarmerPool,
  enemyProjectilePool,
  playerBulletPool,
  releaseAll() {
    gemPool.releaseAll();
    shockwavePool.releaseAll();
    rockDebrisPool.releaseAll();
    blastFireballPool.releaseAll();
    particleDebrisPool.releaseAll();
    swarmerPool.releaseAll();
    enemyProjectilePool.releaseAll();
    playerBulletPool.releaseAll();
  },
  getStats() {
    return {
      gems: `${gemPool.getActiveCount()} / ${gemPool.capacity}`,
      shockwaves: `${shockwavePool.getActiveCount()} / ${shockwavePool.capacity}`,
      rockDebris: `${rockDebrisPool.getActiveCount()} / ${rockDebrisPool.capacity}`,
      blastFireballs: `${blastFireballPool.getActiveCount()} / ${blastFireballPool.capacity}`,
      particleDebris: `${particleDebrisPool.getActiveCount()} / ${particleDebrisPool.capacity}`,
      swarmers: `${swarmerPool.getActiveCount()} / ${swarmerPool.capacity}`,
      enemyProjectiles: `${enemyProjectilePool.getActiveCount()} / ${enemyProjectilePool.capacity}`,
      playerBullets: `${playerBulletPool.getActiveCount()} / ${playerBulletPool.capacity}`
    };
  }
};
