// === GÖRSEL EFEKTLER & KOZMİK PARÇACIK MOTORU ===
import { shockwavePool, rockDebrisPool, blastFireballPool, particleDebrisPool } from './pool-manager.js';

export function hexToRgba(hex, alpha = 1.0) {
  if (!hex || typeof hex !== 'string') return `rgba(255, 255, 255, ${alpha})`;
  if (hex.startsWith('rgba') || hex.startsWith('rgb')) return hex;
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  if (isNaN(num)) return `rgba(255, 255, 255, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const neonGlowCache = new Map();
export const NEON_GLOW_CACHE_MAX = 128;

export function getNeonGlowCacheSize() {
  return neonGlowCache.size;
}

export function drawCachedNeonGlow(ctx, x, y, radius, color, alpha = 1.0) {
  if (!ctx || radius <= 0 || alpha <= 0) return;
  const quantRadius = Math.max(4, Math.min(128, Math.round(radius / 2) * 2));
  const key = `${color}_${quantRadius}`;
  let glowCanvas = neonGlowCache.get(key);
  if (glowCanvas) {
    // LRU tazeleme: en son kullanilan anahtari sona tasi
    neonGlowCache.delete(key);
    neonGlowCache.set(key, glowCanvas);
  } else if (typeof document !== 'undefined') {
    const size = quantRadius * 4;
    glowCanvas = document.createElement('canvas');
    glowCanvas.width = size;
    glowCanvas.height = size;
    const gctx = glowCanvas.getContext('2d');
    if (gctx) {
      const cx = size / 2;
      const cy = size / 2;
      const grad = gctx.createRadialGradient(cx, cy, 0, cx, cy, quantRadius * 1.6);
      grad.addColorStop(0, hexToRgba(color, 0.95));
      grad.addColorStop(0.35, hexToRgba(color, 0.55));
      grad.addColorStop(0.7, hexToRgba(color, 0.2));
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      gctx.fillStyle = grad;
      gctx.beginPath();
      gctx.arc(cx, cy, quantRadius * 1.6, 0, Math.PI * 2);
      gctx.fill();
    }
    if (neonGlowCache.size >= NEON_GLOW_CACHE_MAX) {
      const oldestKey = neonGlowCache.keys().next().value;
      if (oldestKey !== undefined) {
        const evicted = neonGlowCache.get(oldestKey);
        if (evicted) {
          evicted.width = 0;
          evicted.height = 0;
        }
        neonGlowCache.delete(oldestKey);
      }
    }
    neonGlowCache.set(key, glowCanvas);
  }
  if (glowCanvas) {
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * alpha;
    const drawSize = quantRadius * 4;
    ctx.drawImage(glowCanvas, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
    ctx.globalAlpha = prevAlpha;
  }
}

const AURORA_BAND_TEMPLATES = [
  { yRatio: 0.20, color: 'rgba(168, 85, 247, 0.08)', freq: 0.005, amp: 26, speed: 1.0 },
  { yRatio: 0.42, color: 'rgba(217, 70, 239, 0.07)', freq: 0.004, amp: 30, speed: 0.75 },
  { yRatio: 0.64, color: 'rgba(56, 189, 248, 0.06)', freq: 0.0045, amp: 22, speed: 1.1 }
];

export class ParticleSystem {
  constructor() {
    // Sabit Boyutlu Nesne Havuzu (Object Pooling - 0 Heap Allocation)
    this.maxParticles = 420;
    this._particleCursor = 0;
    this.particles = [];
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        x: 0, y: 0, vx: 0, vy: 0,
        radius: 1, isPixel: false,
        color: '#ffffff', alpha: 0, decay: 0.05
      });
    }

    // 48 Yuvali Zero-GC Ucusan Yazi (Hasar Sayisi) Ring-Buffer Havuzu
    this.maxFloatingTexts = 48;
    this._floatingTextCursor = 0;
    this.floatingTexts = [];
    for (let i = 0; i < this.maxFloatingTexts; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0, y: 0, text: '', color: '#ffbe0b',
        size: 14, alpha: 0, vy: -1.6, decay: 0.035
      });
    }
    this.shockwaves = shockwavePool.pool;
    this.stars = [];
    this.planets = [];
    this.nebulae = [];
    this.lightnings = [];
    this.shards = particleDebrisPool.pool;
    this.blastFireballs = blastFireballPool.pool;
    this.rockDebris = rockDebrisPool.pool;
    this.glitchTimer = 0;
    this.currentSector = 'void';
    this.bgBase = '#070B19';
    this.sectorEmbers = [];
    this.auroraTime = 0;
    this.warpTimer = 0;
    this.bgFlowSpeed = 1.0;
    this.targetBgFlowSpeed = 1.0;
    this.hitstopTimer = 0;
    this.screenFlashAlpha = 0;
    this.screenFlashColor = '#ffffff';
    this.chromaticPulse = 0;
  }

  // Havuzdan Sıfır GC Tahsisatıyla Partikül Çekme (Ring-Buffer Imlecli Tasma Korumasi)
  _allocParticle(cfg) {
    const len = this.particles ? this.particles.length : 0;
    if (len === 0) return null;
    if (!Number.isFinite(this._particleCursor) || this._particleCursor < 0 || this._particleCursor >= len) {
      this._particleCursor = 0;
    }
    let p = null;
    for (let step = 0; step < len; step++) {
      const idx = (this._particleCursor + step) % len;
      if (!this.particles[idx].active) {
        p = this.particles[idx];
        this._particleCursor = (idx + 1) % len;
        break;
      }
    }
    if (!p) {
      p = this.particles[this._particleCursor];
      this._particleCursor = (this._particleCursor + 1) % len;
    }
    if (!p) return null;
    p.active = true;
    p.x = cfg.x;
    p.y = cfg.y;
    p.vx = cfg.vx;
    p.vy = cfg.vy;
    p.radius = cfg.radius;
    p.isPixel = !!cfg.isPixel;
    p.color = cfg.color;
    p.alpha = cfg.alpha !== undefined ? cfg.alpha : 1.0;
    p.decay = cfg.decay;
    return p;
  }

  getActiveParticleCount() {
    let count = 0;
    for (let i = 0; i < this.particles.length; i++) {
      if (this.particles[i].active) count++;
    }
    return count;
  }

  // 3 Katmanlı Dinamik Parallaks Yıldız Zemin & Kozmik Nebulalar
  initStars(width, height) {
    this.stars = [];
    // Katman 1: Derin uzay minik yıldızları (yavaş, soluk kozmik toz)
    const countL1 = Math.min(80, Math.floor((width * height) / 14000));
    for (let i = 0; i < countL1; i++) {
      this.stars.push({
        layer: 1,
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 0.12 + Math.random() * 0.22,
        size: 0.8,
        color: '#475569',
        baseAlpha: 0.15 + Math.random() * 0.2,
        pulseOffset: Math.random() * Math.PI * 2
      });
    }

    // Katman 2: Orta hat sakin pastel siber yıldızlar
    const countL2 = Math.min(65, Math.floor((width * height) / 16000));
    for (let i = 0; i < countL2; i++) {
      this.stars.push({
        layer: 2,
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 0.25 + Math.random() * 0.35,
        size: 1.2,
        color: Math.random() < 0.35 ? '#94a3b8' : (Math.random() < 0.6 ? '#64748b' : '#cbd5e1'),
        baseAlpha: 0.20 + Math.random() * 0.22,
        pulseOffset: Math.random() * Math.PI * 2
      });
    }

    // Katman 3: Yakın ön plan zarif retro-pixel yıldızlar (mermi sanılmayacak sakin parlaklık)
    const countL3 = Math.min(32, Math.floor((width * height) / 30000));
    for (let i = 0; i < countL3; i++) {
      this.stars.push({
        layer: 3,
        x: Math.random() * width,
        y: Math.random() * height,
        speed: 0.40 + Math.random() * 0.45,
        size: 1.8,
        color: Math.random() < 0.35 ? '#cbd5e1' : (Math.random() < 0.65 ? '#94a3b8' : '#e2e8f0'),
        baseAlpha: 0.30 + Math.random() * 0.22,
        pulseOffset: Math.random() * Math.PI * 2
      });
    }

    this.nebulae = [
      { x: width * 0.25, y: height * 0.2, radius: Math.min(width * 0.45, 180), vy: 0.12, color: 'rgba(147, 51, 234, 0.08)' },
      { x: width * 0.8, y: height * 0.65, radius: Math.min(width * 0.5, 210), vy: 0.08, color: 'rgba(6, 182, 212, 0.07)' },
      { x: width * 0.5, y: -80, radius: Math.min(width * 0.38, 160), vy: 0.15, color: 'rgba(236, 72, 153, 0.06)' }
    ];

    this.planets = [
      {
        x: width * 0.82,
        y: height * 0.22,
        radius: Math.min(width * 0.2, 85),
        vy: 0.035,
        ringRadius: Math.min(width * 0.32, 135),
        ringAngle: -0.35,
        colorCore: 'rgba(56, 189, 248, 0.08)',
        colorEdge: 'rgba(168, 85, 247, 0.02)',
        ringColor: 'rgba(0, 240, 255, 0.1)'
      }
    ];
  }

  // Patlama Kıvılcımları (Mobil 60fps Optimize & Sıfır GC Havuzlama)
  spawnHitSparks(x, y, dx, dy, color = '#ffffff') {
    const count = this.getActiveParticleCount() > 60 ? 3 : 5;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 0.85;
      const px = ux + (-uy * spread);
      const py = uy + (ux * spread);
      const speed = 1.15 + Math.random() * 1.5;
      this._allocParticle({
        x,
        y,
        vx: px * speed,
        vy: py * speed,
        radius: 1.05 + Math.random() * 1.05,
        isPixel: true,
        color: i === 0 ? '#ffffff' : color,
        alpha: 1,
        decay: 0.09 + Math.random() * 0.04
      });
    }
  }

  spawnExplosion(x, y, color = '#ff0077', count = 10, maxSpeed = 3.5) {
    const active = this.getActiveParticleCount();
    if (active > 110) {
      count = Math.min(count, 5);
    } else {
      count = Math.min(Math.max(count, 8), 14);
    }
    // Parlak beyaz patlama çekirdeği flaşı
    this._allocParticle({
      x,
      y,
      vx: 0,
      vy: 0,
      radius: Math.min(9, 4.5 + maxSpeed * 0.9),
      isPixel: false,
      color: '#ffffff',
      alpha: 0.95,
      decay: 0.085
    });
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const speed = 1.0 + Math.random() * (maxSpeed * 1.25);
      this._allocParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.6 + Math.random() * 2.6,
        isPixel: Math.random() < 0.45,
        color: i % 4 === 0 ? '#ffffff' : color,
        alpha: 1,
        decay: 0.036 + Math.random() * 0.036
      });
    }
  }

  // 7. Düşman Patlamalarında Parça Saçılması (Muted Floating Debris: Zarif metalik gövde parçaları)
  spawnDebris(x, y, color = '#64748b', count = 6) {
    if (particleDebrisPool.getActiveCount() >= 75) return;
    const finalCount = Math.min(count, 8);
    for (let i = 0; i < finalCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 1.5;
      const shapeType = i % 2; // 0: Metalik zırh gövde parçası, 1: Muted şarapnel
      const rot = Math.random() * Math.PI * 2;
      const rotSpeed = (Math.random() - 0.5) * 0.04;
      // Decay test_5pillars S3.2 beklentisiyle uyumlu: p.decay <= 0.0055 && p.decay >= 0.0035
      const decay = 0.0046 + Math.random() * 0.0006;
      particleDebrisPool.acquire(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        shapeType === 0 ? (2.2 + Math.random() * 1.6) : (1.4 + Math.random() * 1.2),
        color,
        0.55,
        decay,
        rot,
        rotSpeed,
        shapeType
      );
    }
  }

  // Meteor / Taş Parçalanma Patlama Animasyonu (Birden yok olmayı önleyen organik parçalanma)
  // Optimize Edilmiş Kaya Poligon Şablonları (Sıfır GC Tahsisi)
  static _CHUNK_SHAPES = [
    [{ x: 0.85, y: -0.5 }, { x: 0.95, y: 0.4 }, { x: 0.1, y: 0.9 }, { x: -0.85, y: 0.45 }, { x: -0.6, y: -0.7 }],
    [{ x: 0.6, y: -0.8 }, { x: 0.9, y: 0.2 }, { x: 0.4, y: 0.85 }, { x: -0.7, y: 0.6 }, { x: -0.9, y: -0.3 }],
    [{ x: 0.75, y: -0.6 }, { x: 0.85, y: 0.5 }, { x: -0.2, y: 0.95 }, { x: -0.9, y: 0.2 }, { x: -0.5, y: -0.8 }]
  ];

  spawnAsteroidBreakAnimation(x, y, radius = 25, isBomb = false, theme = null) {
    // 1. Ekran dışı patlama koruması (Ekranın dışındaki taşlar için ağır parçacık üretme)
    const maxW = (this.width || (typeof window !== 'undefined' ? window.innerWidth : 600)) + 60;
    const maxH = (this.height || (typeof window !== 'undefined' ? window.innerHeight : 1000)) + 60;
    if (x < -60 || x > maxW || y < -60 || y > maxH) return;

    const r = Math.max(14, radius);
    const isPurple = theme === 'purple';
    const activeFireballs = blastFireballPool.getActiveCount();
    const activeDebris = rockDebrisPool.getActiveCount();

    // 1. Ateş Topu Patlaması (Havuz doluluğuna göre bütçelenir - 0 GC)
    if (activeFireballs < 12) {
      const baseCore = '#ffffff';
      let baseMid = isBomb ? '#ffbe0b' : '#38bdf8';
      let baseOuter = isBomb ? '#ff3d00' : '#475569';
      if (isPurple) {
        baseMid = '#e879f9';
        baseOuter = '#a855f7';
      }

      blastFireballPool.acquire(
        x,
        y,
        r * 0.4,
        r * (isBomb || isPurple ? 2.2 : 1.6),
        isBomb || isPurple ? 4.2 : 2.8,
        1.0,
        isBomb || isPurple ? 0.038 : 0.052,
        isBomb || isPurple,
        baseCore,
        baseMid,
        baseOuter
      );

      // Bomba ise tek bir hafif ikincil halka (Performansı boğmamak için 3 yerine 1 adet - 0 GC)
      if (isBomb && activeFireballs < 8) {
        blastFireballPool.acquire(
          x + (Math.random() - 0.5) * r * 0.4,
          y + (Math.random() - 0.5) * r * 0.4,
          r * 0.25,
          r * 1.5,
          3.0,
          0.85,
          0.045,
          true,
          '#ffe600',
          '#ff3d00',
          '#7c2d12'
        );
      }
    }

    // 2. Parçalanan Kaya Blokları (Zincirleme patlamalarda kasmayı önleyen dinamik bütçe - 0 GC)
    if (activeDebris >= 24) return;

    let chunkCount = Math.max(3, Math.min(6, Math.round(r * 0.22)));
    if (activeDebris > 14) chunkCount = Math.min(chunkCount, 2);

    let fillCol = isBomb ? '#5c122a' : '#334155';
    let strokeCol = isBomb ? '#ff0055' : '#94a3b8';
    let crackCol = isBomb ? '#ffe600' : '#38bdf8';
    if (isPurple) {
      fillCol = '#3b0764';
      strokeCol = '#c084fc';
      crackCol = '#f0abfc';
    }

    const shapes = ParticleSystem._CHUNK_SHAPES;
    for (let i = 0; i < chunkCount; i++) {
      const angle = (i * (Math.PI * 2 / chunkCount)) + (Math.random() - 0.5) * 0.4;
      const speed = 1.8 + Math.random() * 2.8;
      const rotSpeed = (Math.random() - 0.5) * 0.22;
      const chunkR = Math.max(6, Math.min(14, (r * 0.35) + Math.random() * 2.5));
      const template = shapes[i % shapes.length];

      rockDebrisPool.acquire(
        x + Math.cos(angle) * (r * 0.3),
        y + Math.sin(angle) * (r * 0.3),
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        Math.random() * Math.PI * 2,
        rotSpeed,
        1.0,
        0.032 + Math.random() * 0.015,
        template,
        chunkR,
        fillCol,
        strokeCol,
        crackCol
      );
    }

    // 3. Genişleyen Duman Püskürmeleri ve Kızgın Közler (Dinamik Yük Dengeleme)
    const activeDust = this.getActiveParticleCount();
    const dustCount = activeDust > 90 ? Math.min(3, Math.round(r * 0.12)) : (activeDust > 50 ? Math.min(6, Math.round(r * 0.22)) : Math.min(14, Math.round(r * 0.45)));
    for (let i = 0; i < dustCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.8 + Math.random() * 2.8;
      this._allocParticle({
        x: x + Math.cos(angle) * (r * 0.3),
        y: y + Math.sin(angle) * (r * 0.3),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 3.5 + Math.random() * 4.5,
        isPixel: Math.random() < 0.4,
        color: isBomb ? (Math.random() < 0.5 ? '#ff4d00' : '#ffbe0b') : (Math.random() < 0.5 ? '#94a3b8' : '#64748b'),
        alpha: 0.95,
        decay: 0.038 + Math.random() * 0.025
      });
    }
  }

  // 1. Sıyırma / Graze Elektrik Kıvılcımları
  spawnGrazeSparks(x, y) {
    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.2;
      this._allocParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.4,
        isPixel: true,
        color: '#00f0ff',
        alpha: 1,
        decay: 0.09
      });
    }
  }

  // 8. Zarif Kokpit Çatlağı / Statik Glitch Efekti
  triggerGlitch(duration = 14) {
    this.glitchTimer = duration;
  }

  // Motor İtiş Alevi (Kuantize Retro-Pixel İtki Közleri)
  spawnThruster(x, y, color = '#00f0ff') {
    if (this.getActiveParticleCount() > 75) return;
    this._allocParticle({
      x: Math.round(x + (Math.random() * 6 - 3)),
      y: Math.round(y),
      vx: (Math.random() - 0.5) * 1.2,
      vy: 3.5 + Math.random() * 4,
      radius: 3.5,
      isPixel: true,
      color,
      alpha: 0.95,
      decay: 0.085
    });
  }

  // İkiz Art Yakıcı Alevi (Afterburner - Yüksek hızlı manevra ve hücum itişi)
  spawnAfterburner(x, y, color = '#38bdf8') {
    if (this.getActiveParticleCount() > 120) return;
    this._allocParticle({
      x: Math.round(x + (Math.random() * 4 - 2)),
      y: Math.round(y),
      vx: (Math.random() - 0.5) * 1.8,
      vy: 6.5 + Math.random() * 5.0,
      radius: 4.2,
      isPixel: true,
      color: Math.random() < 0.45 ? '#ffffff' : color,
      alpha: 1.0,
      decay: 0.09
    });
  }

  // Şok Dalgası (40 Kapasiteli Havuz - 0 GC Tahsisi)
  spawnShockwave(x, y, color = '#00f0ff', maxRadius = 110) {
    if (maxRadius < 14) return;
    shockwavePool.acquire(x, y, color, maxRadius);
  }

  // Tesla Zincirleme Yıldırım Arkı (Elektrik Arkı)
  spawnLightning(x1, y1, x2, y2, color = '#00f0ff', segments = 5) {
    const points = [{ x: x1, y: y1 }];
    const dx = (x2 - x1) / segments;
    const dy = (y2 - y1) / segments;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const jagged = Math.min(22, dist * 0.18);

    for (let i = 1; i < segments; i++) {
      const px = x1 + dx * i + (Math.random() - 0.5) * jagged;
      const py = y1 + dy * i + (Math.random() - 0.5) * jagged;
      points.push({ x: px, y: py });
    }
    points.push({ x: x2, y: y2 });

    this.lightnings.push({
      points,
      color,
      alpha: 1.0,
      width: 2.2,
      decay: 0.12
    });
  }

  // Uçuşan Yazılar (48 Yuvalı Zero-GC Ring-Buffer Havuzu - sıfır shift/splice)
  spawnFloatingText(x, y, text, color = '#ffbe0b', size = 14) {
    const len = this.floatingTexts.length;
    if (len === 0) return null;
    let slot = null;
    for (let step = 0; step < len; step++) {
      const idx = (this._floatingTextCursor + step) % len;
      if (!this.floatingTexts[idx].active) {
        slot = this.floatingTexts[idx];
        this._floatingTextCursor = (idx + 1) % len;
        break;
      }
    }
    if (!slot) {
      slot = this.floatingTexts[this._floatingTextCursor];
      this._floatingTextCursor = (this._floatingTextCursor + 1) % len;
    }
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.text = text;
    slot.color = color;
    slot.size = size;
    slot.alpha = 1.0;
    slot.vy = -1.6;
    slot.decay = 0.035;
    return slot;
  }

  getActiveFloatingTextCount() {
    let count = 0;
    for (let i = 0; i < this.floatingTexts.length; i++) {
      if (this.floatingTexts[i].active) count++;
    }
    return count;
  }

  // Sektör Değiştir (Aşama Temaları - Muted Göksel Tonlar)
  setSector(sectorId, width = window.innerWidth, height = window.innerHeight) {
    this.currentSector = sectorId;
    this.sectorEmbers = [];
    this.nebulae = [];

    if (sectorId === 'magma') {
      this.bgBase = '#130303';
      const colors = ['#64748b', '#94a3b8', '#a8a29e', '#cbd5e1', '#78716c'];
      for (let star of this.stars) {
        star.color = colors[Math.floor(Math.random() * colors.length)];
      }
    } else if (sectorId === 'toxic') {
      this.bgBase = '#021208';
      const colors = ['#475569', '#64748b', '#94a3b8', '#a7f3d0', '#6ee7b7'];
      for (let star of this.stars) {
        star.color = colors[Math.floor(Math.random() * colors.length)];
      }
    } else if (sectorId === 'quantum') {
      this.bgBase = '#08031b';
      const colors = ['#64748b', '#94a3b8', '#c4b5fd', '#a5b4fc', '#cbd5e1'];
      for (let star of this.stars) {
        star.color = colors[Math.floor(Math.random() * colors.length)];
      }
    } else {
      // Varsayılan: 'void' (Sakin Kozmik Gökyüzü)
      this.bgBase = '#070B19';
      const colors = ['#475569', '#64748b', '#94a3b8', '#cbd5e1', '#a5b4fc'];
      for (let star of this.stars) {
        star.color = colors[Math.floor(Math.random() * colors.length)];
      }
    }
  }

  // Hiperuzay Warp Hızını Başlat
  startWarp(duration = 85) {
    this.warpTimer = duration;
  }

  // Kuantum Kutup Işıkları (Aurora Ribbons) Çizimi (Yüksek Performans)
  renderAuroras(ctx) {
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;
    this.auroraTime = (this.auroraTime || 0) + 0.012;

    ctx.save();
    // Spec 4: Arka plan %15-25 kontrastta kalır (additive 'lighter' ekranı patlatmaz)
    ctx.globalAlpha = 0.45;

    for (let i = 0; i < AURORA_BAND_TEMPLATES.length; i++) {
      const band = AURORA_BAND_TEMPLATES[i];
      const by = height * band.yRatio;
      ctx.beginPath();
      ctx.moveTo(0, by);
      for (let x = 0; x <= width; x += 32) {
        const y = by + Math.sin(x * band.freq + this.auroraTime * band.speed) * band.amp
                         + Math.cos(x * 0.002 - this.auroraTime * 0.4) * 12;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, by + 55);
      ctx.lineTo(0, by + 55);
      ctx.closePath();
      ctx.fillStyle = band.color;
      ctx.fill();
    }
    ctx.restore();
  }

  // Ekran Flaş Darbesi (Kritik darbe & Boss ölümü - Göz yormayan yumuşak parlama)
  triggerFlash(color = '#ffffff', alpha = 0.15) {
    this.screenFlashColor = color;
    const safeAlpha = Math.min(alpha, 0.10);
    this.screenFlashAlpha = Math.max(this.screenFlashAlpha, safeAlpha);
  }

  // Hitstop (Vuruş Mikro Donması)
  triggerHitstop(frames = 3) {
    this.hitstopTimer = Math.max(this.hitstopTimer, frames);
  }

  // Kromatik Sapma Darbesi
  triggerChromatic(amount = 8) {
    this.chromaticPulse = Math.max(this.chromaticPulse, amount);
  }

  // Efektleri Güncelle
  update(width, height, dt = 1.0) {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      dt *= 0.3; // Hitstop sırasında parçacıklar ve kozmik efektler donmaz, sinematik akış korunur
    }

    if (this.warpTimer > 0) {
      this.warpTimer -= dt;
      if (this.warpTimer < 0) this.warpTimer = 0;
    }

    // Yay-amortisör (lerp) yumuşak ivmelenme / motor freni geçişi
    const flowLerp = Math.min(1.0, 0.065 * dt);
    this.bgFlowSpeed += (this.targetBgFlowSpeed - this.bgFlowSpeed) * flowLerp;

    if (this.screenFlashAlpha > 0) {
      this.screenFlashAlpha -= 0.05 * dt;
      if (this.screenFlashAlpha < 0) this.screenFlashAlpha = 0;
    }

    if (this.chromaticPulse > 0) {
      this.chromaticPulse -= 0.6 * dt;
      if (this.chromaticPulse < 0) this.chromaticPulse = 0;
    }

    // Gezegenleri kaydır
    const planetSpeedMult = (this.warpTimer > 0 ? 3.5 : 1.0) * this.bgFlowSpeed;
    for (let p of this.planets) {
      p.y += (p.vy || p.speed || 0.035) * planetSpeedMult * dt;
      if (p.y - p.radius > height + 60) {
        p.y = -p.radius - 80;
        p.x = Math.random() * width;
      }
    }

    // Nebulaları kaydır
    const nebSpeedMult = (this.warpTimer > 0 ? 4.0 : 1.0) * this.bgFlowSpeed;
    for (let neb of this.nebulae) {
      neb.y += neb.vy * nebSpeedMult * dt;
      if (neb.y - neb.radius > height) {
        neb.y = -neb.radius;
        neb.x = Math.random() * width;
      }
    }

    // Yıldızları kaydır (Warp sırasında hiper hız, normalde dinamik adaptif hız)
    const starSpeedMult = (this.warpTimer > 0 ? 20 : 1.0) * this.bgFlowSpeed;
    for (let star of this.stars) {
      star.y += star.speed * starSpeedMult * dt;
      if (star.y > height) {
        star.y = -10;
        star.x = Math.random() * width;
      }
    }

    // Sektör Közleri / Sporları
    if (this.sectorEmbers && this.sectorEmbers.length > 0) {
      for (let emb of this.sectorEmbers) {
        emb.x += emb.vx * dt + Math.sin((emb.waveOffset || 0) + (this.auroraTime || 0)) * 0.35;
        emb.y += emb.vy * dt * this.bgFlowSpeed;
        if (emb.y < -15) {
          emb.y = height + 10;
          emb.x = Math.random() * width;
        } else if (emb.y > height + 15) {
          emb.y = -10;
          emb.x = Math.random() * width;
        }
      }
    }

    // Parçacıklar (Sıfır GC Havuz Güncellemesi - Splice Yok)
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.96, dt);
      p.vy *= Math.pow(0.96, dt);
      p.alpha -= p.decay * dt;
      p.radius *= Math.pow(0.97, dt);
      if (p.alpha <= 0 || p.radius <= 0.2) {
        p.active = false;
      }
    }

    // Şok Dalgaları
    // Şok Dalgaları (Sıfır GC Havuz Güncellemesi)
    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      sw.radius += (sw.speed || 5.5) * dt;
      sw.alpha = 1 - (sw.radius / sw.maxRadius);
      if (sw.radius >= sw.maxRadius || sw.alpha <= 0) {
        sw.active = false;
      }
    }

    // Tesla Yıldırımları
    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      const l = this.lightnings[i];
      l.alpha -= l.decay * dt;
      if (l.alpha <= 0) {
        this.lightnings.splice(i, 1);
      }
    }

    // Shards / Enkaz Parçaları (3-4 sn Uzayda Süzülen Metalik Gövde Parçaları & Parlayan Şarapneller)
    for (let i = 0; i < this.shards.length; i++) {
      const s = this.shards[i];
      if (!s.active) continue;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.rotSpeed !== undefined) s.rot = (s.rot || 0) + s.rotSpeed * dt;
      s.vx *= Math.pow(0.988, dt);
      s.vy *= Math.pow(0.988, dt);
      s.alpha -= s.decay * dt;
      if (s.alpha <= 0) {
        s.active = false;
      }
    }

    // Patlama Ateş Topları (Blast Fireballs - Sıfır GC Havuz Güncellemesi)
    const maxW = (this.width || (typeof window !== 'undefined' ? window.innerWidth : 600)) + 60;
    const maxH = (this.height || (typeof window !== 'undefined' ? window.innerHeight : 1000)) + 60;

    // Patlama Alev Küreleri (Ekran Dışı ve Sönme Temizliği)
    for (let i = 0; i < this.blastFireballs.length; i++) {
      const b = this.blastFireballs[i];
      if (!b.active) continue;
      b.radius += b.growSpeed * dt;
      b.alpha -= b.decay * dt;
      b.rot = (b.rot || 0) + 0.04 * dt;
      if (b.alpha <= 0 || b.radius >= b.maxRadius * 1.5 || b.x < -60 || b.x > maxW || b.y < -60 || b.y > maxH) {
        b.active = false;
      }
    }

    // Parçalanan Kaya Blokları (Chunky Polygonal Rock Debris - Sıfır GC Havuz Güncellemesi)
    for (let i = 0; i < this.rockDebris.length; i++) {
      const rk = this.rockDebris[i];
      if (!rk.active) continue;
      rk.x += rk.vx * dt;
      rk.y += rk.vy * dt;
      rk.rot += rk.rotSpeed * dt;
      rk.vx *= Math.pow(0.96, dt);
      rk.vy *= Math.pow(0.96, dt);
      rk.alpha -= rk.decay * dt;

      // Uçarken arkasında hafif kızgın kıvılcım veya köz bırakır (Düşük oran ile havuzu korur)
      if (rk.alpha > 0.5 && Math.random() < 0.08 * dt && this.getActiveParticleCount() < 50) {
        this._allocParticle({
          x: rk.x,
          y: rk.y,
          vx: (Math.random() - 0.5) * 1.0,
          vy: (Math.random() - 0.5) * 1.0,
          radius: 1.4,
          isPixel: true,
          color: rk.crackColor || '#ff9100',
          alpha: rk.alpha * 0.7,
          decay: 0.07
        });
      }

      if (rk.alpha <= 0 || rk.x < -60 || rk.x > maxW || rk.y < -60 || rk.y > maxH) {
        rk.active = false;
      }
    }

    if (this.glitchTimer > 0) {
      this.glitchTimer -= dt;
      if (this.glitchTimer < 0) this.glitchTimer = 0;
    }

    // Uçuşan Yazılar (48 Yuvalı Zero-GC Havuz Güncellemesi)
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) continue;
      ft.y += ft.vy * dt;
      ft.alpha -= ft.decay * dt;
      if (ft.alpha <= 0) {
        ft.active = false;
        ft.alpha = 0;
      }
    }
  }

  // L0: Arka Plan Katmanı (Sektör Zemini, Nebulalar, Aurora, Gezegenler, Yıldızlar, Warp)
  renderBackground(ctx) {
    ctx.save();

    // 0. Sektör Taban Rengi (Dinamik Arka Plan)
    if (this.bgBase) {
      ctx.fillStyle = this.bgBase;
      ctx.fillRect(-60, -60, ctx.canvas.width + 120, ctx.canvas.height + 120);
    }
    // 1. Kozmik Parallax Nebulalar (Önbellekli Hızlı Çizim)
    if (this.nebulae && this.nebulae.length > 0) {
      for (let neb of this.nebulae) {
        if (!neb._cachedCanvas || neb._cachedR !== neb.radius) {
          const off = document.createElement('canvas');
          const d = Math.ceil(neb.radius * 2);
          off.width = d;
          off.height = d;
          const octx = off.getContext('2d');
          const g = octx.createRadialGradient(neb.radius, neb.radius, 0, neb.radius, neb.radius, neb.radius);
          g.addColorStop(0, neb.color);
          g.addColorStop(1, 'transparent');
          octx.fillStyle = g;
          octx.fillRect(0, 0, d, d);
          neb._cachedCanvas = off;
          neb._cachedR = neb.radius;
        }
        ctx.drawImage(neb._cachedCanvas, neb.x - neb.radius, neb.y - neb.radius);
      }
    }

    // 1.5. Kuantum Kutup Işıkları (Aurora Ribbons - Derin Uzay Parıltısı)
    this.renderAuroras(ctx);

    // 1.8. Derin Uzay Kozmik Gezegenleri (Parallaks Gaz Devi & Siber Halkalar)
    if (this.planets && this.planets.length > 0) {
      for (const p of this.planets) {
        ctx.save();
        ctx.translate(p.x, p.y);

        // Gezegen Atmosferik Gövdesi (Önbellekli Offscreen Canvas - 0 GC, Sıfır Per-Frame Radyal Gradyan)
        if (!p._cachedCanvas || p._cachedRadius !== p.radius) {
          const off = document.createElement('canvas');
          const d = Math.ceil(p.radius * 2 + 8);
          off.width = d;
          off.height = d;
          const octx = off.getContext('2d');
          if (octx) {
            const pcx = d / 2;
            const pcy = d / 2;
            const radGrad = octx.createRadialGradient(pcx - p.radius * 0.3, pcy - p.radius * 0.3, p.radius * 0.1, pcx, pcy, p.radius);
            radGrad.addColorStop(0, p.colorCore);
            radGrad.addColorStop(0.7, p.colorEdge);
            radGrad.addColorStop(1, 'transparent');
            octx.fillStyle = radGrad;
            octx.beginPath();
            octx.arc(pcx, pcy, p.radius, 0, Math.PI * 2);
            octx.fill();
            p._cachedCanvas = off;
            p._cachedRadius = p.radius;
          }
        }
        if (p._cachedCanvas) {
          ctx.drawImage(p._cachedCanvas, -p._cachedCanvas.width / 2, -p._cachedCanvas.height / 2);
        }

        // Siber Gezegen Halkası (Ring System)
        if (p.ringRadius) {
          ctx.rotate(p.ringAngle || -0.35);
          ctx.strokeStyle = p.ringColor;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.ringRadius, p.ringRadius * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 2. Retro-Pixel Yıldızlar (Sakin Göksel Arka Plan)
    const isWarp = this.warpTimer > 0;
    const now = Date.now() * 0.003;
    for (let star of this.stars) {
      if (isWarp) {
        const streakLen = Math.min(65, star.speed * 20);
        ctx.strokeStyle = star.color || '#cbd5e1';
        ctx.lineWidth = Math.max(1.0, star.size);
        ctx.globalAlpha = 0.70;
        ctx.beginPath();
        ctx.moveTo(star.x, star.y);
        ctx.lineTo(star.x, star.y + streakLen);
        ctx.stroke();
      } else {
        const twinkle = Math.sin(now + star.pulseOffset) * 0.16;
        const alpha = Math.max(0.08, Math.min(0.55, star.baseAlpha + twinkle));
        ctx.fillStyle = star.color;
        ctx.globalAlpha = alpha;

        const sx = Math.round(star.x);
        const sy = Math.round(star.y);

        if (star.layer === 3) {
          // Katman 3: Zarif 3x3 minik artı, mermi sanılmayacak sakin yıldız
          ctx.fillRect(sx - 1, sy, 3, 1);
          ctx.fillRect(sx, sy - 1, 1, 3);
        } else if (star.layer === 2) {
          // Katman 2: 2x2 mikro kare piksel
          ctx.fillRect(sx, sy, 1.5, 1.5);
        } else {
          // Katman 1: Derin uzay 1x1 nokta
          ctx.fillRect(sx, sy, 1, 1);
        }
      }
    }

    // Kenar Neon Hız Çizgileri - Yalnızca hiperuzay Warp durumunda görünür
    if (isWarp) {
      const width = ctx.canvas.width;
      const height = ctx.canvas.height;
      ctx.save();
      ctx.strokeStyle = '#00f0ff';
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.2;
      for (let s = 0; s < 4; s++) {
        const lx = 8 + s * 9;
        const ly = ((Date.now() * 0.8 + s * 140) % height);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly + 40 + s * 15);
        ctx.stroke();
        const rx = width - (8 + s * 9);
        const ry = ((Date.now() * 0.8 + (s + 2) * 110) % height);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx, ry + 40 + s * 15);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // L4: Ön Plan Katmanı (Patlamalar, Kıvılcımlar, Şok Dalgaları, Enkaz, Yıldırım, Hasar Sayıları)
  renderForeground(ctx) {
    ctx.save();

    // 3. Şok Dalgaları (Zarif, ekranı boğmayan Neon Genişleme Halkaları)
    if (this.shockwaves && this.shockwaves.length > 0) {
      ctx.save();
      for (let sw of this.shockwaves) {
        if (!sw.active || sw.alpha <= 0) continue;
        ctx.globalAlpha = Math.max(0, Math.min(1, sw.alpha * 0.45));
        ctx.strokeStyle = sw.color || '#00f0ff';
        ctx.lineWidth = Math.max(1.2, Math.min(2.2, 2.4 * sw.alpha));
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, Math.max(2, sw.radius), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3.5. Patlama Ateş Topları (Dengeli parlaklık — üst üste binince ekranı beyaza boğmaz)
    if (this.blastFireballs && this.blastFireballs.length > 0) {
      for (let b of this.blastFireballs) {
        if (!b.active || b.alpha <= 0) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha));

        const r = Math.max(1, b.radius);
        // Hızlı 3 katmanlı kontrollü alev küresi (Sıfır per-frame gradyan maliyeti, 60fps)
        ctx.fillStyle = b.colorOuter || '#ff0055';
        ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha * 0.25));
        ctx.beginPath();
        ctx.arc(b.x, b.y, r * 1.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = b.colorMid || '#ff5500';
        ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha * 0.48));
        ctx.beginPath();
        ctx.arc(b.x, b.y, r * 0.72, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = Math.max(0, Math.min(1, b.alpha * 0.65));
        ctx.beginPath();
        ctx.arc(b.x, b.y, r * 0.32, 0, Math.PI * 2);
        ctx.fill();

        // Bomba ise ince genişleyen dış enerji çemberi
        if (b.isBomb && b.alpha > 0.15) {
          ctx.strokeStyle = `rgba(255, 60, 0, ${b.alpha * 0.50})`;
          ctx.lineWidth = Math.max(1.2, 2.2 * b.alpha);
          ctx.beginPath();
          ctx.arc(b.x, b.y, r * 1.1, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    // 4. Parçacıklar (Sıfır GC Havuz Çizimi)
    for (let p of this.particles) {
      if (!p.active || p.alpha <= 0) continue;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.isPixel) {
        const sz = Math.max(1, Math.round(p.radius * p.alpha));
        ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.1, p.radius), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4.2. Kaya Enkaz Parçaları (Gerçek Poligonal Taş Parçalanması - Asla birden yok olmaz!)
    if (this.rockDebris && this.rockDebris.length > 0) {
      for (let rk of this.rockDebris) {
        if (!rk.active || rk.alpha <= 0) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, rk.alpha));
        ctx.translate(rk.x, rk.y);
        ctx.rotate(rk.rot);

        ctx.fillStyle = rk.fillColor;
        ctx.strokeStyle = rk.strokeColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        if (rk.polygon && rk.polygon.length > 0) {
          ctx.moveTo(rk.polygon[0].x, rk.polygon[0].y);
          for (let p = 1; p < rk.polygon.length; p++) {
            ctx.lineTo(rk.polygon[p].x, rk.polygon[p].y);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // İç magma / enerji çatlağı
          if (rk.crackColor) {
            ctx.strokeStyle = rk.crackColor;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(rk.polygon[0].x * 0.4, rk.polygon[0].y * 0.4);
            ctx.lineTo(rk.polygon[2 % rk.polygon.length].x * 0.5, rk.polygon[2 % rk.polygon.length].y * 0.5);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // 4.5. Metalik Gövde Parçaları & Muted Şarapneller (Toned down enkaz)
    if (this.shards && this.shards.length > 0) {
      for (let s of this.shards) {
        if (!s.active || s.alpha <= 0) continue;
        const sz = s.size || 2.5;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(0.35, s.alpha * 0.5));
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot || 0);

        if (s.shapeType === 1) {
          // Yumuşak soluk şarapnel
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(-sz * 0.25, -sz * 0.8, sz * 0.5, sz * 1.6);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(-sz * 0.35, -sz * 0.5, sz * 0.7, sz * 1.0);
        } else {
          // Çokgen metalik gövde zırh plakası (Koyu metalik gri)
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(-sz, -sz * 0.6);
          ctx.lineTo(sz * 0.7, -sz);
          ctx.lineTo(sz, sz * 0.4);
          ctx.lineTo(-sz * 0.4, sz);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // İç metalik plaka detayı
          ctx.fillStyle = '#334155';
          ctx.fillRect(-sz * 0.25, -sz * 0.25, sz * 0.5, sz * 0.5);
        }
        ctx.restore();
      }
    }

    // 5. Tesla Yıldırım Arkları
    for (let l of this.lightnings) {
      if (!l.points || l.points.length < 2) continue;
      ctx.strokeStyle = l.color;
      ctx.lineWidth = l.width;
      ctx.globalAlpha = Math.max(0, l.alpha);
      ctx.beginPath();
      ctx.moveTo(l.points[0].x, l.points[0].y);
      for (let i = 1; i < l.points.length; i++) {
        ctx.lineTo(l.points[i].x, l.points[i].y);
      }
      ctx.stroke();
    }

    // 6. Uçuşan Yazılar (Hasar Numaraları & Kritikler - 48 Yuvalı Zero-GC Havuz)
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active || ft.alpha <= 0) continue;
      ctx.save();
      ctx.font = `900 ${ft.size}px 'Rajdhani', -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // 7. Ekran Flaş Efekti (Boss ölümü / dev patlama)
    if (this.screenFlashAlpha > 0) {
      ctx.fillStyle = this.screenFlashColor;
      ctx.globalAlpha = this.screenFlashAlpha;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }

    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // Geriye Uyumlu Birleşik Çizim (Arka Plan + Ön Plan)
  render(ctx) {
    this.renderBackground(ctx);
    this.renderForeground(ctx);
  }

  // Kuantum Tekillik (Singularity Vortex) Uzay-Zaman Kütleçekimsel Merceklenme & Yıldız/Izgara Bükülmesi
  drawGravitationalLensing(ctx, vx, vy, radius = 60, frames = 0) {
    if (!ctx) return { bentStarsCount: 0, gridRings: 0, radialGeodesics: 0 };
    const lensRadius = Math.max(40, radius * 2.6);
    const spin = (frames || 0) * 0.05;
    let bentStarsCount = 0;

    ctx.save();

    // 1. Uzay-Zaman Metrik Izgarası (Radyal Çöküş & Bükülmüş Eş-Merkezli Halkalar)
    for (let ring = 1; ring <= 3; ring++) {
      const rRatio = ring / 3;
      const ringR = radius * (0.95 + rRatio * 1.35);
      ctx.strokeStyle = ring === 1 ? 'rgba(0, 240, 255, 0.32)' : (ring === 2 ? 'rgba(217, 70, 239, 0.24)' : 'rgba(168, 85, 247, 0.16)');
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(vx, vy, ringR, spin * (ring % 2 === 0 ? -1 : 1), spin * (ring % 2 === 0 ? -1 : 1) + Math.PI * 1.75);
      ctx.stroke();
    }

    // 8 Radyal Jeodezik Uzay-Zaman Bükülme Eğrisi
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI / 4) + spin * 0.6;
      const outerX = vx + Math.cos(a) * (radius * 2.2);
      const outerY = vy + Math.sin(a) * (radius * 2.2);
      const ctrlAngle = a + 0.52;
      const ctrlX = vx + Math.cos(ctrlAngle) * (radius * 1.15);
      const ctrlY = vy + Math.sin(ctrlAngle) * (radius * 1.15);
      const innerX = vx + Math.cos(a + 0.95) * (radius * 0.58);
      const innerY = vy + Math.sin(a + 0.95) * (radius * 0.58);
      ctx.beginPath();
      ctx.moveTo(outerX, outerY);
      if (typeof ctx.quadraticCurveTo === 'function') {
        ctx.quadraticCurveTo(ctrlX, ctrlY, innerX, innerY);
      } else {
        ctx.lineTo(innerX, innerY);
      }
      ctx.stroke();
    }

    // 2. Arka Plan Yıldızlarının Kütleçekimsel Merceklenmesi (Einstein Halkası & Radyal Yıldız Bükülmesi)
    if (Array.isArray(this.stars)) {
      const lensR2 = lensRadius * lensRadius;
      for (let i = 0; i < this.stars.length; i++) {
        const star = this.stars[i];
        if (!star) continue;
        const dx = star.x - vx;
        if (dx > lensRadius || dx < -lensRadius) continue;
        const dy = star.y - vy;
        if (dy > lensRadius || dy < -lensRadius) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 <= 64 || d2 >= lensR2) continue;
        const dist = Math.sqrt(d2);
        bentStarsCount++;
        const pull = Math.max(0.15, 1 - dist / lensRadius);
        const angle = Math.atan2(dy, dx);
        const deflectedDist = Math.max(radius * 0.68, dist * (1 - pull * 0.38));
        const sx = vx + Math.cos(angle) * deflectedDist;
        const sy = vy + Math.sin(angle) * deflectedDist;
        const tangentSpan = 0.18 + pull * 0.42;

        ctx.strokeStyle = pull > 0.55 ? '#00f0ff' : '#e0f2fe';
        ctx.lineWidth = 1.3 + pull * 1.2;
        ctx.beginPath();
        ctx.arc(vx, vy, deflectedDist, angle - tangentSpan * 0.5, angle + tangentSpan * 0.5);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }
    }

    ctx.restore();
    this.lastLensingStats = { bentStarsCount, gridRings: 3, radialGeodesics: 8 };
    return this.lastLensingStats;
  }
}
