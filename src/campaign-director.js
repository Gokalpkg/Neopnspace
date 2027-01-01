// === NEON SPACE SURVIVOR — 38-CHAPTER FORMATIONS, MID-CHAPTER OBJECTIVES & BOSS MECHANICS ===

export const FORMATION_PATTERNS = {
  v_wedge: {
    id: 'v_wedge',
    nameKey: 'formation_v_wedge',
    defaultName: 'V-WEDGE ASSAULT',
    generate(width = 400, count = 5) {
      const n = Math.max(3, Math.min(7, count));
      const cx = width * 0.5;
      const spreadX = Math.min(48, (width - 80) / Math.max(2, n - 1));
      const pts = [];
      const half = Math.floor(n / 2);
      for (let i = 0; i < n; i++) {
        const offset = i - half;
        pts.push({
          x: Math.max(32, Math.min(width - 32, cx + offset * spreadX)),
          y: -36 - Math.abs(offset) * 32,
          role: offset === 0 ? 'leader' : 'wing'
        });
      }
      return pts;
    }
  },
  pincer_flank: {
    id: 'pincer_flank',
    nameKey: 'formation_pincer_flank',
    defaultName: 'PINCER FLANK',
    generate(width = 400, count = 6) {
      const pairs = Math.max(2, Math.min(4, Math.floor(count / 2)));
      const pts = [];
      for (let i = 0; i < pairs; i++) {
        pts.push({ x: 38 + (i % 2) * 26, y: -32 - i * 40, role: 'flank_left' });
        pts.push({ x: width - 38 - (i % 2) * 26, y: -32 - i * 40, role: 'flank_right' });
      }
      return pts;
    }
  },
  phalanx_shield_wall: {
    id: 'phalanx_shield_wall',
    nameKey: 'formation_phalanx_wall',
    defaultName: 'PHALANX SHIELD WALL',
    generate(width = 400, count = 5) {
      // Guarantees an open escape lane on one side so the wall is always fair
      const n = Math.max(3, Math.min(5, count));
      const gapRight = Math.random() < 0.5;
      const startX = gapRight ? 42 : Math.max(96, width * 0.28);
      const endX = gapRight ? Math.min(width - 96, width * 0.72) : width - 42;
      const step = n > 1 ? (endX - startX) / (n - 1) : 0;
      const pts = [];
      for (let i = 0; i < n; i++) {
        pts.push({
          x: startX + i * step,
          y: -40 - (i % 2) * 14,
          role: i === Math.floor(n / 2) ? 'vanguard' : 'escort'
        });
      }
      return pts;
    }
  },
  orbital_ring: {
    id: 'orbital_ring',
    nameKey: 'formation_orbital_ring',
    defaultName: 'ORBITAL RING',
    generate(width = 400, count = 6) {
      const n = Math.max(4, Math.min(8, count));
      const cx = Math.max(110, Math.min(width - 110, width * (0.35 + Math.random() * 0.3)));
      const cy = -85;
      const rx = Math.min(72, width * 0.22);
      const ry = 42;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n;
        pts.push({
          x: Math.max(32, Math.min(width - 32, cx + Math.cos(angle) * rx)),
          y: cy + Math.sin(angle) * ry,
          role: i === 0 ? 'anchor' : 'orbiter'
        });
      }
      return pts;
    }
  },
  sniper_crossfire: {
    id: 'sniper_crossfire',
    nameKey: 'formation_sniper_crossfire',
    defaultName: 'SNIPER CROSSFIRE',
    generate(width = 400, count = 4) {
      const pts = [
        { x: Math.max(44, width * 0.16), y: -36, role: 'sniper' },
        { x: Math.min(width - 44, width * 0.84), y: -36, role: 'sniper' },
        { x: width * 0.5, y: -74, role: 'spotter' }
      ];
      if (count >= 4) {
        pts.push({ x: width * 0.5, y: -24, role: 'vanguard' });
      }
      return pts;
    }
  },
  swarm_spiral: {
    id: 'swarm_spiral',
    nameKey: 'formation_swarm_spiral',
    defaultName: 'SWARM SPIRAL',
    generate(width = 400, count = 7) {
      const n = Math.max(5, Math.min(9, count));
      const cx = width * 0.5;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const angle = t * Math.PI * 2.2;
        const radius = 24 + t * Math.min(90, width * 0.28);
        pts.push({
          x: Math.max(30, Math.min(width - 30, cx + Math.cos(angle) * radius)),
          y: -28 - i * 22,
          role: 'swarmer'
        });
      }
      return pts;
    }
  }
};

export const MID_CHAPTER_OBJECTIVES = {
  intercept_convoy: {
    id: 'intercept_convoy',
    titleKey: 'obj_intercept_convoy',
    defaultTitle: 'INTERCEPT SUPPLY CONVOY',
    target: 2,
    rewardCrystals: 140,
    rewardNovaGems: 5
  },
  survive_surge: {
    id: 'survive_surge',
    titleKey: 'obj_survive_surge',
    defaultTitle: 'SURVIVE HYPER-SURGE (12s)',
    target: 12,
    rewardCrystals: 160,
    rewardNovaGems: 6
  },
  clear_elites: {
    id: 'clear_elites',
    titleKey: 'obj_clear_elites',
    defaultTitle: 'ELIMINATE TACTICAL ELITES',
    target: 3,
    rewardCrystals: 180,
    rewardNovaGems: 8
  },
  collect_beacons: {
    id: 'collect_beacons',
    titleKey: 'obj_collect_beacons',
    defaultTitle: 'SECURED QUANTUM DATA CORES',
    target: 2,
    rewardCrystals: 150,
    rewardNovaGems: 5
  }
};

export const BOSS_SIGNATURE_MECHANICS = {
  boss_vanguard: {
    phase2Threshold: 0.60,
    phase3Threshold: 0.30,
    mechanic: 'laser_sweep_telegraph',
    cooldownFrames: 260,
    telegraphFrames: 55
  },
  boss_dreadnought: {
    phase2Threshold: 0.60,
    phase3Threshold: 0.30,
    mechanic: 'shield_pylons',
    cooldownFrames: 300,
    telegraphFrames: 50
  },
  boss_nebula: {
    phase2Threshold: 0.60,
    phase3Threshold: 0.30,
    mechanic: 'laser_sweep_telegraph',
    cooldownFrames: 240,
    telegraphFrames: 55
  },
  boss_titan: {
    phase2Threshold: 0.60,
    phase3Threshold: 0.30,
    mechanic: 'shield_pylons',
    cooldownFrames: 280,
    telegraphFrames: 50
  },
  boss_chrono: {
    phase2Threshold: 0.60,
    phase3Threshold: 0.30,
    mechanic: 'chrono_echo_burst',
    cooldownFrames: 250,
    telegraphFrames: 60
  },
  boss_apex: {
    phase2Threshold: 0.60,
    phase3Threshold: 0.30,
    mechanic: 'gravity_well_pull',
    cooldownFrames: 240,
    telegraphFrames: 60
  }
};

const FORMATION_ORDER = [
  'v_wedge',
  'pincer_flank',
  'phalanx_shield_wall',
  'orbital_ring',
  'sniper_crossfire',
  'swarm_spiral'
];

const OBJECTIVE_ORDER = [
  'intercept_convoy',
  'survive_surge',
  'clear_elites',
  'collect_beacons'
];

/**
 * Deterministic tactical profile for any Campaign Chapter (1-38).
 */
export function getChapterTacticalProfile(level) {
  const lvl = Math.max(1, Math.min(38, Math.floor(Number(level) || 1)));
  const primaryFormationId = FORMATION_ORDER[(lvl - 1) % FORMATION_ORDER.length];
  const secondaryFormationId = FORMATION_ORDER[(lvl + 2) % FORMATION_ORDER.length];
  const objectiveId = OBJECTIVE_ORDER[(lvl - 1) % OBJECTIVE_ORDER.length];
  const objective = MID_CHAPTER_OBJECTIVES[objectiveId];

  return {
    level: lvl,
    primaryFormation: FORMATION_PATTERNS[primaryFormationId],
    secondaryFormation: FORMATION_PATTERNS[secondaryFormationId],
    formationIntervalSec: Math.max(12, 22 - Math.floor(lvl / 5)),
    objectiveTriggerRatio: 0.35,
    objective: {
      ...objective,
      rewardCrystals: objective.rewardCrystals + lvl * 6,
      rewardNovaGems: objective.rewardNovaGems + Math.floor(lvl / 8)
    }
  };
}

/**
 * Stateful tracker for a single run's mid-chapter objective.
 */
export class ChapterObjectiveTracker {
  constructor(level) {
    this.profile = getChapterTacticalProfile(level);
    this.active = false;
    this.completed = false;
    this.failed = false;
    this.progress = 0;
    this.target = this.profile.objective.target;
    this.elapsedSec = 0;
    this.damagedDuringSurge = false;
  }

  trigger() {
    if (this.active || this.completed || this.failed) return false;
    this.active = true;
    this.progress = 0;
    this.elapsedSec = 0;
    this.damagedDuringSurge = false;
    return true;
  }

  recordEvent(eventType, amount = 1) {
    if (!this.active || this.completed || this.failed) return false;
    const objId = this.profile.objective.id;
    if (objId === 'intercept_convoy' && eventType === 'convoy_kill') {
      this.progress += amount;
    } else if (objId === 'clear_elites' && eventType === 'elite_kill') {
      this.progress += amount;
    } else if (objId === 'collect_beacons' && eventType === 'beacon_collect') {
      this.progress += amount;
    } else if (objId === 'survive_surge' && eventType === 'player_hit') {
      this.damagedDuringSurge = true;
      this.progress = 0; // Reset flawless surge timer on hit
    }

    if (this.progress >= this.target) {
      this.completed = true;
      this.active = false;
      return true;
    }
    return false;
  }

  tick(dtSec) {
    if (!this.active || this.completed || this.failed) return false;
    const dt = Math.max(0, Number(dtSec) || 0);
    this.elapsedSec += dt;
    if (this.profile.objective.id === 'survive_surge') {
      this.progress = Math.min(this.target, this.progress + dt);
      if (this.progress >= this.target) {
        this.completed = true;
        this.active = false;
        return true;
      }
    }
    return false;
  }

  getReward() {
    return {
      crystals: this.profile.objective.rewardCrystals,
      novaGems: this.profile.objective.rewardNovaGems
    };
  }
}
