// === NEON SPACE SURVIVOR - KOZMİK ESERLER / RELIC SİSTEMİ ===
// Elit düşmanları yenince veya sektör atlayınca sunulan 3 seçenekli pasif eserler

export const COSMIC_RELICS = [
  {
    id: 'reactive_overload',
    tier: 'cosmic',
    nameKey: 'relic_reactive_overload_name',
    descKey: 'relic_reactive_overload_desc',
    icon: 'reactive_overload',
    color: '#00f0ff',
    rarityScore: 90
  },
  {
    id: 'quantum_mirror',
    tier: 'legendary',
    nameKey: 'relic_quantum_mirror_name',
    descKey: 'relic_quantum_mirror_desc',
    icon: 'quantum_mirror',
    color: '#bf5af2',
    rarityScore: 80
  },
  {
    id: 'graze_mines',
    tier: 'rare',
    nameKey: 'relic_graze_mines_name',
    descKey: 'relic_graze_mines_desc',
    icon: 'graze_mines',
    color: '#ffbe0b',
    rarityScore: 65
  },
  {
    id: 'glass_annihilator',
    tier: 'cosmic',
    nameKey: 'relic_glass_annihilator_name',
    descKey: 'relic_glass_annihilator_desc',
    icon: 'glass_annihilator',
    color: '#ff0055',
    rarityScore: 95
  },
  {
    id: 'chrono_drift',
    tier: 'legendary',
    nameKey: 'relic_chrono_drift_name',
    descKey: 'relic_chrono_drift_desc',
    icon: 'chrono_drift',
    color: '#38bdf8',
    rarityScore: 85
  },
  {
    id: 'plasma_leech',
    tier: 'rare',
    nameKey: 'relic_plasma_leech_name',
    descKey: 'relic_plasma_leech_desc',
    icon: 'plasma_leech',
    color: '#05ffa1',
    rarityScore: 70
  },
  {
    id: 'orbital_familiar',
    tier: 'legendary',
    nameKey: 'relic_orbital_familiar_name',
    descKey: 'relic_orbital_familiar_desc',
    icon: 'orbital_familiar',
    color: '#ffd700',
    rarityScore: 85
  },
  {
    id: 'chain_lightning',
    tier: 'rare',
    nameKey: 'relic_chain_lightning_name',
    descKey: 'relic_chain_lightning_desc',
    icon: 'chain_lightning',
    color: '#00f0ff',
    rarityScore: 60
  },
  {
    id: 'void_singularity',
    tier: 'cosmic',
    nameKey: 'relic_void_singularity_name',
    descKey: 'relic_void_singularity_desc',
    icon: 'void_singularity',
    color: '#a855f7',
    rarityScore: 92
  },
  {
    id: 'supercharged_dash',
    tier: 'rare',
    nameKey: 'relic_supercharged_dash_name',
    descKey: 'relic_supercharged_dash_desc',
    icon: 'supercharged_dash',
    color: '#ff5500',
    rarityScore: 60
  },
  {
    id: 'astral_harvester',
    tier: 'rare',
    nameKey: 'relic_astral_harvester_name',
    descKey: 'relic_astral_harvester_desc',
    icon: 'astral_harvester',
    color: '#05ffa1',
    rarityScore: 60
  },
  {
    id: 'berserker_core',
    tier: 'legendary',
    nameKey: 'relic_berserker_core_name',
    descKey: 'relic_berserker_core_desc',
    icon: 'berserker_core',
    color: '#ff0055',
    rarityScore: 80
  },
  {
    id: 'titan_bulkhead',
    tier: 'rare',
    nameKey: 'relic_titan_bulkhead_name',
    descKey: 'relic_titan_bulkhead_desc',
    icon: 'titan_bulkhead',
    color: '#64748b',
    rarityScore: 65
  },
  {
    id: 'photon_accelerator',
    tier: 'legendary',
    nameKey: 'relic_photon_accelerator_name',
    descKey: 'relic_photon_accelerator_desc',
    icon: 'photon_accelerator',
    color: '#ffbe0b',
    rarityScore: 75
  },
  {
    id: 'frostbite_shards',
    tier: 'rare',
    nameKey: 'relic_frostbite_shards_name',
    descKey: 'relic_frostbite_shards_desc',
    icon: 'frostbite_shards',
    color: '#38bdf8',
    rarityScore: 65
  },
  {
    id: 'magnetic_overdrive',
    tier: 'rare',
    nameKey: 'relic_magnetic_overdrive_name',
    descKey: 'relic_magnetic_overdrive_desc',
    icon: 'magnetic_overdrive',
    color: '#c084fc',
    rarityScore: 60
  },
  {
    id: 'cosmic_catalyst',
    tier: 'legendary',
    nameKey: 'relic_cosmic_catalyst_name',
    descKey: 'relic_cosmic_catalyst_desc',
    icon: 'cosmic_catalyst',
    color: '#00f0ff',
    rarityScore: 82
  },
  {
    id: 'nano_repair',
    tier: 'cosmic',
    nameKey: 'relic_nano_repair_name',
    descKey: 'relic_nano_repair_desc',
    icon: 'nano_repair',
    color: '#10b981',
    rarityScore: 90
  },
  {
    id: 'hyper_thrusters',
    tier: 'rare',
    nameKey: 'relic_hyper_thrusters_name',
    descKey: 'relic_hyper_thrusters_desc',
    icon: 'hyper_thrusters',
    color: '#00f0ff',
    rarityScore: 65
  },
  {
    id: 'solar_flair',
    tier: 'legendary',
    nameKey: 'relic_solar_flair_name',
    descKey: 'relic_solar_flair_desc',
    icon: 'solar_flair',
    color: '#ff3d00',
    rarityScore: 78
  }
];

export const RELIC_TIERS = {
  rare: { nameKey: 'relic_tier_rare', color: '#00f0ff', border: 'rgba(0, 240, 255, 0.5)' },
  legendary: { nameKey: 'relic_tier_legendary', color: '#ffd700', border: 'rgba(255, 215, 0, 0.6)' },
  cosmic: { nameKey: 'relic_tier_cosmic', color: '#ff0055', border: 'rgba(255, 0, 85, 0.7)' }
};

export function getRandomRelicChoices(activeRelics = {}, count = 3) {
  const available = COSMIC_RELICS.filter(r => !activeRelics[r.id]);
  if (available.length <= count) return [...available];

  // Weighted Fisher-Yates / sampling without replacement based on rarityScore
  // Higher rarityScore (e.g. cosmic=90-95) gets lower draw weight than rare (60-70)
  const pool = available.map(relic => ({
    relic,
    weight: Math.max(5, 115 - (Number(relic.rarityScore) || 65))
  }));
  const picked = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    let totalWeight = 0;
    for (let j = 0; j < pool.length; j++) {
      totalWeight += pool[j].weight;
    }
    let roll = Math.random() * totalWeight;
    let chosenIdx = pool.length - 1;
    for (let j = 0; j < pool.length; j++) {
      roll -= pool[j].weight;
      if (roll <= 0) {
        chosenIdx = j;
        break;
      }
    }
    picked.push(pool[chosenIdx].relic);
    // Swap-remove (Fisher-Yates O(1) removal)
    const lastIdx = pool.length - 1;
    pool[chosenIdx] = pool[lastIdx];
    pool.pop();
  }
  return picked;
}
