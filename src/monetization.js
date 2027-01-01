// === NEON SPACE SURVIVOR — MONETIZATION, DUAL CURRENCY, SEASON PASS, VIP & GROWTH FUND ===
import { t } from './i18n.js';
import { sounds } from './audio.js';
import { vibrate } from './vibration.js';
import { analytics } from './analytics.js';
import { getCurrentSeasonId } from './leaderboard.js';

export const MONETIZATION_PRODUCTS = {
  neon_no_ads: {
    id: 'neon_no_ads',
    type: 'NON_CONSUMABLE',
    crystalBonusMult: 1.20,
    grantsNoAds: true
  },
  neon_starter_pack: {
    id: 'neon_starter_pack',
    type: 'NON_CONSUMABLE',
    crystals: 1500,
    novaGems: 120,
    reviveTokens: 3,
    xpBoostHours: 72,
    xpBoostMult: 1.15,
    grantsNoAds: false, // Resolved cannibalization: No-Ads is exclusively sold via neon_no_ads
    oneTime: true
  },
  neon_season_pass: {
    id: 'neon_season_pass',
    type: 'NON_CONSUMABLE',
    seasonBound: true,
    bonusNovaGems: 100
  },
  neon_monthly_vip: {
    id: 'neon_monthly_vip',
    type: 'SUBSCRIPTION',
    durationDays: 30,
    dailyCrystals: 150,
    dailyNovaGems: 15,
    crystalBonusMult: 1.15,
    extraFreeRerolls: 1
  },
  neon_growth_fund: {
    id: 'neon_growth_fund',
    type: 'NON_CONSUMABLE',
    oneTime: true
  },
  neon_gems_small: {
    id: 'neon_gems_small',
    type: 'CONSUMABLE',
    novaGems: 120
  },
  neon_gems_medium: {
    id: 'neon_gems_medium',
    type: 'CONSUMABLE',
    novaGems: 350
  }
};

export const GROWTH_FUND_MILESTONES = [
  { chapter: 3,  novaGems: 100, crystals: 350 },
  { chapter: 6,  novaGems: 120, crystals: 450 },
  { chapter: 10, novaGems: 160, crystals: 600 },
  { chapter: 15, novaGems: 200, crystals: 750 },
  { chapter: 20, novaGems: 240, crystals: 900 },
  { chapter: 25, novaGems: 280, crystals: 1050 },
  { chapter: 30, novaGems: 320, crystals: 1200 },
  { chapter: 38, novaGems: 380, crystals: 1500 }
];

export const SEASON_PASS_TIERS = Array.from({ length: 20 }, (_, idx) => {
  const tier = idx + 1;
  const isMilestone = tier % 5 === 0;
  return {
    tier,
    xpRequired: tier * 250,
    free: {
      crystals: isMilestone ? 220 + tier * 15 : 80 + tier * 10,
      novaGems: isMilestone ? 15 + tier : 0,
      revives: tier === 10 || tier === 20 ? 1 : 0
    },
    premium: {
      crystals: isMilestone ? 500 + tier * 25 : 180 + tier * 15,
      novaGems: isMilestone ? 60 + tier * 2 : 20,
      revives: isMilestone ? 1 : 0
    }
  };
});

function getUtcDateKey(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 10);
}

// === DUAL CURRENCY: NOVA GEMS (PREMIUM) + CRYSTALS (SOFT) ===
export function getNovaGems() {
  try {
    const val = parseInt(localStorage.getItem('neon_nova_gems') || '0', 10);
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch (e) {
    return 0;
  }
}

export function setNovaGems(value) {
  const safe = Math.max(0, Math.floor(Number(value) || 0));
  try {
    localStorage.setItem('neon_nova_gems', String(safe));
  } catch (e) {}
  return safe;
}

export function addNovaGems(amount, gameInstance = null) {
  const delta = Math.max(0, Math.floor(Number(amount) || 0));
  if (delta <= 0) return getNovaGems();
  const next = setNovaGems(getNovaGems() + delta);
  if (gameInstance) {
    gameInstance.novaGems = next;
    if (typeof gameInstance.updateCurrencyDisplays === 'function') {
      gameInstance.updateCurrencyDisplays();
    } else if (typeof gameInstance.updateCrystalsDisplay === 'function') {
      gameInstance.updateCrystalsDisplay();
    }
  }
  return next;
}

export function spendNovaGems(amount, gameInstance = null) {
  const cost = Math.max(0, Math.floor(Number(amount) || 0));
  const current = getNovaGems();
  if (cost <= 0) return { success: true, balance: current };
  if (current < cost) return { success: false, balance: current, insufficient: true };
  const next = setNovaGems(current - cost);
  if (gameInstance) {
    gameInstance.novaGems = next;
    if (typeof gameInstance.updateCurrencyDisplays === 'function') {
      gameInstance.updateCurrencyDisplays();
    } else if (typeof gameInstance.updateCrystalsDisplay === 'function') {
      gameInstance.updateCrystalsDisplay();
    }
  }
  return { success: true, balance: next };
}

function grantCrystals(amount, gameInstance = null) {
  const delta = Math.max(0, Math.floor(Number(amount) || 0));
  if (delta <= 0) return 0;
  if (gameInstance) {
    gameInstance.totalCrystals = (gameInstance.totalCrystals || 0) + delta;
    try { localStorage.setItem('neon_total_crystals', String(gameInstance.totalCrystals)); } catch (e) {}
    if (gameInstance.pilotStats) {
      gameInstance.pilotStats.lifetimeCrystals = (gameInstance.pilotStats.lifetimeCrystals || 0) + delta;
      if (typeof gameInstance.savePilotStats === 'function') gameInstance.savePilotStats();
    }
    if (typeof gameInstance.updateCrystalsDisplay === 'function') gameInstance.updateCrystalsDisplay();
    return gameInstance.totalCrystals;
  }
  const cur = parseInt(localStorage.getItem('neon_total_crystals') || '0', 10) || 0;
  const next = cur + delta;
  try { localStorage.setItem('neon_total_crystals', String(next)); } catch (e) {}
  return next;
}

function grantRevives(amount) {
  const delta = Math.max(0, Math.floor(Number(amount) || 0));
  if (delta <= 0) return 0;
  const prev = parseInt(localStorage.getItem('neon_bonus_revives') || '0', 10) || 0;
  const next = prev + delta;
  try { localStorage.setItem('neon_bonus_revives', String(next)); } catch (e) {}
  return next;
}

// === SEASON PASS MANAGER ===
export class SeasonPassManager {
  constructor(gameInstance = null) {
    this.game = gameInstance;
    this.storageKey = 'neon_season_pass_state';
  }

  getState(nowDate = new Date()) {
    const seasonId = getCurrentSeasonId(nowDate);
    let parsed = null;
    try {
      parsed = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
    } catch (e) {}
    if (!parsed || parsed.seasonId !== seasonId) {
      parsed = {
        seasonId,
        xp: 0,
        premiumUnlocked: false,
        claimedFree: [],
        claimedPremium: []
      };
      this._saveState(parsed);
    }
    return parsed;
  }

  _saveState(state) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(state));
    } catch (e) {}
  }

  getTierFromXp(xp) {
    const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
    let tier = 0;
    for (const def of SEASON_PASS_TIERS) {
      if (safeXp >= def.xpRequired) tier = def.tier;
      else break;
    }
    return tier;
  }

  addXp(amount, nowDate = new Date()) {
    const delta = Math.max(0, Math.floor(Number(amount) || 0));
    const state = this.getState(nowDate);
    if (delta <= 0) return { ...state, tier: this.getTierFromXp(state.xp) };
    state.xp += delta;
    this._saveState(state);
    return { ...state, tier: this.getTierFromXp(state.xp) };
  }

  unlockPremium(nowDate = new Date()) {
    const state = this.getState(nowDate);
    if (state.premiumUnlocked) return { alreadyUnlocked: true, state };
    state.premiumUnlocked = true;
    this._saveState(state);
    return { alreadyUnlocked: false, state };
  }

  claimTier(tier, track = 'free', nowDate = new Date()) {
    const def = SEASON_PASS_TIERS.find(tDef => tDef.tier === tier);
    if (!def) return { success: false, error: 'invalid_tier' };
    const state = this.getState(nowDate);
    const unlockedTier = this.getTierFromXp(state.xp);
    if (tier > unlockedTier) return { success: false, error: 'tier_locked' };

    const isPremium = track === 'premium';
    if (isPremium && !state.premiumUnlocked) {
      return { success: false, error: 'premium_required' };
    }

    const claimedList = isPremium ? state.claimedPremium : state.claimedFree;
    if (claimedList.includes(tier)) {
      return { success: false, error: 'already_claimed' };
    }

    const reward = isPremium ? def.premium : def.free;
    claimedList.push(tier);
    this._saveState(state);

    if (reward.crystals > 0) grantCrystals(reward.crystals, this.game);
    if (reward.novaGems > 0) addNovaGems(reward.novaGems, this.game);
    if (reward.revives > 0) grantRevives(reward.revives);

    return {
      success: true,
      tier,
      track,
      crystals: reward.crystals,
      novaGems: reward.novaGems,
      revives: reward.revives
    };
  }

  claimAllAvailable(nowDate = new Date()) {
    const state = this.getState(nowDate);
    const unlockedTier = this.getTierFromXp(state.xp);
    let totalCrystals = 0;
    let totalNovaGems = 0;
    let totalRevives = 0;
    let claimedCount = 0;

    for (let tier = 1; tier <= unlockedTier; tier++) {
      const freeRes = this.claimTier(tier, 'free', nowDate);
      if (freeRes.success) {
        totalCrystals += freeRes.crystals;
        totalNovaGems += freeRes.novaGems;
        totalRevives += freeRes.revives;
        claimedCount++;
      }
      if (state.premiumUnlocked) {
        const premRes = this.claimTier(tier, 'premium', nowDate);
        if (premRes.success) {
          totalCrystals += premRes.crystals;
          totalNovaGems += premRes.novaGems;
          totalRevives += premRes.revives;
          claimedCount++;
        }
      }
    }
    return { claimedCount, totalCrystals, totalNovaGems, totalRevives };
  }
}

// === MONTHLY VIP SUBSCRIPTION MANAGER ===
export class MonthlyVipManager {
  constructor(gameInstance = null) {
    this.game = gameInstance;
    this.expiryKey = 'neon_monthly_vip_until';
    this.dailyClaimKey = 'neon_monthly_vip_last_claim';
  }

  getExpiryMs() {
    try {
      const v = parseInt(localStorage.getItem(this.expiryKey) || '0', 10);
      return Number.isFinite(v) ? v : 0;
    } catch (e) {
      return 0;
    }
  }

  isActive(nowMs = Date.now()) {
    return this.getExpiryMs() > nowMs;
  }

  getDaysRemaining(nowMs = Date.now()) {
    const rem = this.getExpiryMs() - nowMs;
    if (rem <= 0) return 0;
    return Math.ceil(rem / 86400000);
  }

  activate(days = 30, nowMs = Date.now()) {
    const base = Math.max(nowMs, this.getExpiryMs());
    const nextExpiry = base + Math.max(1, days) * 86400000;
    try {
      localStorage.setItem(this.expiryKey, String(nextExpiry));
    } catch (e) {}
    return nextExpiry;
  }

  canClaimDailyStipend(nowMs = Date.now()) {
    if (!this.isActive(nowMs)) return false;
    const today = getUtcDateKey(nowMs);
    return localStorage.getItem(this.dailyClaimKey) !== today;
  }

  claimDailyStipend(nowMs = Date.now()) {
    if (!this.isActive(nowMs)) return { success: false, error: 'vip_inactive' };
    const today = getUtcDateKey(nowMs);
    if (localStorage.getItem(this.dailyClaimKey) === today) {
      return { success: false, error: 'already_claimed_today' };
    }
    try {
      localStorage.setItem(this.dailyClaimKey, today);
    } catch (e) {}
    const crystals = MONETIZATION_PRODUCTS.neon_monthly_vip.dailyCrystals;
    const novaGems = MONETIZATION_PRODUCTS.neon_monthly_vip.dailyNovaGems;
    grantCrystals(crystals, this.game);
    addNovaGems(novaGems, this.game);
    return { success: true, crystals, novaGems, date: today };
  }
}

// === CHAPTER GROWTH FUND MANAGER ===
export class GrowthFundManager {
  constructor(gameInstance = null) {
    this.game = gameInstance;
    this.ownedKey = 'neon_growth_fund_owned';
    this.claimedKey = 'neon_growth_fund_claimed';
  }

  isPurchased() {
    return localStorage.getItem(this.ownedKey) === 'true';
  }

  unlock() {
    try { localStorage.setItem(this.ownedKey, 'true'); } catch (e) {}
  }

  getClaimedChapters() {
    try {
      const arr = JSON.parse(localStorage.getItem(this.claimedKey) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  _saveClaimed(arr) {
    try { localStorage.setItem(this.claimedKey, JSON.stringify(arr)); } catch (e) {}
  }

  getHighestClearedChapter() {
    if (this.game && Number.isFinite(this.game.unlockedLevel)) {
      return Math.max(0, this.game.unlockedLevel - 1);
    }
    const unlocked = parseInt(localStorage.getItem('neon_unlocked_level') || '1', 10) || 1;
    return Math.max(0, unlocked - 1);
  }

  claimMilestone(chapter, clearedOverride = null) {
    if (!this.isPurchased()) return { success: false, error: 'fund_not_owned' };
    const milestone = GROWTH_FUND_MILESTONES.find(m => m.chapter === chapter);
    if (!milestone) return { success: false, error: 'invalid_milestone' };
    const cleared = clearedOverride !== null ? clearedOverride : this.getHighestClearedChapter();
    if (cleared < chapter) return { success: false, error: 'chapter_not_cleared' };
    const claimed = this.getClaimedChapters();
    if (claimed.includes(chapter)) return { success: false, error: 'already_claimed' };

    claimed.push(chapter);
    this._saveClaimed(claimed);
    grantCrystals(milestone.crystals, this.game);
    addNovaGems(milestone.novaGems, this.game);
    return {
      success: true,
      chapter,
      crystals: milestone.crystals,
      novaGems: milestone.novaGems
    };
  }

  claimAllEligible(clearedOverride = null) {
    if (!this.isPurchased()) return { claimedCount: 0, totalCrystals: 0, totalNovaGems: 0 };
    const cleared = clearedOverride !== null ? clearedOverride : this.getHighestClearedChapter();
    let claimedCount = 0;
    let totalCrystals = 0;
    let totalNovaGems = 0;
    for (const m of GROWTH_FUND_MILESTONES) {
      if (cleared >= m.chapter) {
        const res = this.claimMilestone(m.chapter, cleared);
        if (res.success) {
          claimedCount++;
          totalCrystals += res.crystals;
          totalNovaGems += res.novaGems;
        }
      }
    }
    return { claimedCount, totalCrystals, totalNovaGems };
  }
}

// === UNIFIED GOOGLE PLAY / APP STORE BILLING MANAGER ===
export class BillingManager {
  constructor(gameInstance = null, nativePurchasesPlugin = null) {
    this.game = gameInstance;
    this._nativePurchasesPlugin = nativePurchasesPlugin;
    this.products = { ...MONETIZATION_PRODUCTS };
    this.seasonPass = new SeasonPassManager(gameInstance);
    this.monthlyVip = new MonthlyVipManager(gameInstance);
    this.growthFund = new GrowthFundManager(gameInstance);
    this.lastPurchaseResult = null;
    this.lastNativeCall = null;
    this._purchaseInFlight = null;
  }

  getNativeBridge() {
    if (typeof window === 'undefined') return null;
    if (window.PlayBilling) return { type: 'PlayBilling', api: window.PlayBilling };
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases) {
      return { type: 'NativePurchases', api: window.Capacitor.Plugins.NativePurchases };
    }
    if (
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform() &&
      this._nativePurchasesPlugin
    ) {
      return { type: 'NativePurchases', api: this._nativePurchasesPlugin };
    }
    if (window.CdvPurchase && window.CdvPurchase.store) {
      return { type: 'CdvPurchase', api: window.CdvPurchase.store };
    }
    return null;
  }

  isNoAdsActive() {
    return localStorage.getItem('neon_no_ads') === 'true';
  }

  isStarterPackPurchased() {
    return localStorage.getItem('neon_starter_pack_purchased') === 'true';
  }

  isMonthlyVipActive(nowMs = Date.now()) {
    return this.monthlyVip.isActive(nowMs);
  }

  isGrowthFundPurchased() {
    return this.growthFund.isPurchased();
  }

  isSeasonPassPremiumActive() {
    return this.seasonPass.getState().premiumUnlocked === true;
  }

  isStarterXpBoostActive(nowMs = Date.now()) {
    const until = parseInt(localStorage.getItem('neon_starter_xp_boost_until') || '0', 10) || 0;
    return until > nowMs;
  }

  getCrystalBonusMultiplier(nowMs = Date.now()) {
    let mult = 1.0;
    if (this.isNoAdsActive()) mult *= 1.20;
    if (this.isMonthlyVipActive(nowMs)) mult *= 1.15;
    return Number(mult.toFixed(4));
  }

  getExtraFreeRerolls(nowMs = Date.now()) {
    return this.isMonthlyVipActive(nowMs) ? 1 : 0;
  }

  isBillingAvailable() {
    return !!this.getNativeBridge();
  }

  async purchase(productId) {
    if (this._purchaseInFlight) {
      return { success: false, inFlight: true, error: 'purchase_in_flight', productId };
    }
    const productDef = this.products[productId];
    if (!productDef) {
      return { success: false, error: 'unknown_product', productId };
    }
    if (sounds && sounds.playCardSelect) sounds.playCardSelect();

    if (productId === 'neon_starter_pack' && this.isStarterPackPurchased()) {
      if (this.game && typeof this.game.showToast === 'function') {
        this.game.showToast(t('toast_starter_pack_already_owned'), '#ffbe0b');
      }
      const res = { success: false, alreadyOwned: true, productId };
      this.lastPurchaseResult = res;
      return res;
    }

    if (productId === 'neon_no_ads' && this.isNoAdsActive()) {
      if (this.game && typeof this.game.showToast === 'function') {
        this.game.showToast(t('toast_no_ads_success'), '#05ffa1');
      }
      const res = { success: true, alreadyActive: true, productId, crystalBonusMult: 1.20 };
      this.lastPurchaseResult = res;
      return res;
    }

    if (productId === 'neon_growth_fund' && this.isGrowthFundPurchased()) {
      const res = { success: false, alreadyOwned: true, productId };
      this.lastPurchaseResult = res;
      return res;
    }

    if (productId === 'neon_season_pass' && this.isSeasonPassPremiumActive()) {
      const res = { success: false, alreadyOwned: true, productId };
      this.lastPurchaseResult = res;
      return res;
    }

    const bridge = this.getNativeBridge();
    if (!bridge || !bridge.api) {
      if (this.game && typeof this.game.showToast === 'function') {
        this.game.showToast(t('toast_billing_unavailable'), '#ffbe0b');
      }
      const res = { success: false, unavailable: true, error: 'billing_unavailable', productId };
      this.lastPurchaseResult = res;
      return res;
    }

    this._purchaseInFlight = productId;
    this.lastNativeCall = { bridge: bridge.type, method: 'purchase', productId };
    try {
      const isSub = productDef.type === 'SUBSCRIPTION';
      const isConsumable = productDef.type === 'CONSUMABLE';
      let nativeRes = null;
      if (typeof bridge.api.purchaseProduct === 'function') {
        nativeRes = await bridge.api.purchaseProduct({
          productIdentifier: productId,
          productId,
          productType: isSub ? 'subs' : 'inapp',
          isConsumable
        });
      } else if (typeof bridge.api.purchase === 'function') {
        nativeRes = await bridge.api.purchase(productId);
      } else if (typeof bridge.api.order === 'function') {
        nativeRes = await bridge.api.order(productId);
      } else {
        const res = { success: false, unavailable: true, error: 'billing_method_missing', productId };
        this.lastPurchaseResult = res;
        return res;
      }

      const isVerified = !!(
        nativeRes &&
        nativeRes.success !== false &&
        !nativeRes.cancelled &&
        !nativeRes.error &&
        (
          nativeRes.success === true ||
          nativeRes.transactionId ||
          nativeRes.purchaseToken ||
          nativeRes.orderId ||
          nativeRes.receipt
        )
      );

      if (!isVerified) {
        const res = {
          success: false,
          cancelled: !!(nativeRes && nativeRes.cancelled),
          error: (nativeRes && nativeRes.error) || 'purchase_not_verified',
          productId
        };
        this.lastPurchaseResult = res;
        return res;
      }

      return this.fulfillProduct(productId);
    } catch (e) {
      console.warn('[BillingManager] Native bridge purchase call error:', e);
      const msg = (e && e.message) || 'billing_error';
      const cancelled = /cancel/i.test(msg);
      const res = { success: false, cancelled, error: msg, productId };
      this.lastPurchaseResult = res;
      return res;
    } finally {
      this._purchaseInFlight = null;
    }
  }

  _applyNoAdsCrystalBonusOnce(wasAlreadyNoAds) {
    if (!this.game || !this.game.player) return;
    if (wasAlreadyNoAds || this.game.player._noAdsCrystalBonusApplied) return;
    this.game.player.crystalMultiplier = Number(((this.game.player.crystalMultiplier || 1.0) * 1.20).toFixed(4));
    this.game.player._noAdsCrystalBonusApplied = true;
  }

  fulfillProduct(productId) {
    if (productId === 'neon_no_ads') {
      const wasAlreadyNoAds = this.isNoAdsActive();
      localStorage.setItem('neon_no_ads_purchased', 'true');
      localStorage.setItem('neon_no_ads', 'true');
      try { analytics.logNoAdsPurchased(); } catch (e) {}
      if (this.game) {
        if (this.game.updateNoAdsUI) this.game.updateNoAdsUI();
        if (this.game.updateMonetizationUI) this.game.updateMonetizationUI();
        this._applyNoAdsCrystalBonusOnce(wasAlreadyNoAds);
        if (this.game.showToast) this.game.showToast(t('toast_no_ads_success'), '#05ffa1');
      }
      if (sounds && sounds.playPowerup) sounds.playPowerup();
      if (vibrate && vibrate.success) vibrate.success();
      const res = { success: true, productId, noAds: true, crystalBonusMult: 1.20 };
      this.lastPurchaseResult = res;
      return res;
    }

    if (productId === 'neon_starter_pack') {
      if (this.isStarterPackPurchased()) {
        const res = { success: false, alreadyOwned: true, productId };
        this.lastPurchaseResult = res;
        return res;
      }

      const def = this.products.neon_starter_pack;
      const crystalsGranted = def.crystals;
      const novaGemsGranted = def.novaGems;
      const revivesGranted = def.reviveTokens;

      localStorage.setItem('neon_starter_pack_purchased', 'true');
      // Does NOT set neon_no_ads (no cannibalization); grants 72h +15% XP Boost + Nova Gems instead
      const xpBoostUntil = Date.now() + def.xpBoostHours * 3600000;
      localStorage.setItem('neon_starter_xp_boost_until', String(xpBoostUntil));

      grantRevives(revivesGranted);
      grantCrystals(crystalsGranted, this.game);
      addNovaGems(novaGemsGranted, this.game);

      if (this.game) {
        if (this.game.updateStarterPackUI) this.game.updateStarterPackUI();
        if (this.game.updateMonetizationUI) this.game.updateMonetizationUI();
        if (this.game.showToast) this.game.showToast(t('toast_starter_pack_success'), '#ffd700');
      }
      try { analytics.logEvent('iap_starter_pack_purchased', { crystals: crystalsGranted, nova_gems: novaGemsGranted }); } catch (e) {}
      if (sounds && sounds.playLevelUp) sounds.playLevelUp();
      if (vibrate && vibrate.success) vibrate.success();

      const res = {
        success: true,
        productId,
        crystalsGranted,
        novaGemsGranted,
        revivesGranted,
        noAds: this.isNoAdsActive(),
        grantsNoAds: false,
        xpBoostUntil
      };
      this.lastPurchaseResult = res;
      return res;
    }

    if (productId === 'neon_season_pass') {
      const { alreadyUnlocked } = this.seasonPass.unlockPremium();
      if (alreadyUnlocked) {
        const res = { success: false, alreadyOwned: true, productId };
        this.lastPurchaseResult = res;
        return res;
      }
      const bonusGems = this.products.neon_season_pass.bonusNovaGems || 100;
      addNovaGems(bonusGems, this.game);
      if (this.game) {
        if (this.game.updateMonetizationUI) this.game.updateMonetizationUI();
        if (this.game.showToast) this.game.showToast(t('toast_season_pass_unlocked'), '#c084fc');
      }
      try { analytics.logEvent('iap_season_pass_purchased', { bonus_gems: bonusGems }); } catch (e) {}
      if (sounds && sounds.playLevelUp) sounds.playLevelUp();
      if (vibrate && vibrate.success) vibrate.success();
      const res = { success: true, productId, seasonPassPremium: true, novaGemsGranted: bonusGems };
      this.lastPurchaseResult = res;
      return res;
    }

    if (productId === 'neon_monthly_vip') {
      const expiry = this.monthlyVip.activate(this.products.neon_monthly_vip.durationDays);
      if (this.game) {
        if (this.game.updateMonetizationUI) this.game.updateMonetizationUI();
        if (this.game.showToast) this.game.showToast(t('toast_monthly_vip_active'), '#05ffa1');
      }
      try { analytics.logEvent('iap_monthly_vip_purchased', { days: 30 }); } catch (e) {}
      if (sounds && sounds.playPowerup) sounds.playPowerup();
      if (vibrate && vibrate.success) vibrate.success();
      const res = { success: true, productId, monthlyVip: true, expiresAt: expiry };
      this.lastPurchaseResult = res;
      return res;
    }

    if (productId === 'neon_growth_fund') {
      if (this.isGrowthFundPurchased()) {
        const res = { success: false, alreadyOwned: true, productId };
        this.lastPurchaseResult = res;
        return res;
      }
      this.growthFund.unlock();
      if (this.game) {
        if (this.game.updateMonetizationUI) this.game.updateMonetizationUI();
        if (this.game.showToast) this.game.showToast(t('toast_growth_fund_unlocked'), '#ffbe0b');
      }
      try { analytics.logEvent('iap_growth_fund_purchased', {}); } catch (e) {}
      if (sounds && sounds.playLevelUp) sounds.playLevelUp();
      if (vibrate && vibrate.success) vibrate.success();
      const res = { success: true, productId, growthFund: true };
      this.lastPurchaseResult = res;
      return res;
    }

    if (productId === 'neon_gems_small' || productId === 'neon_gems_medium') {
      const novaGemsGranted = this.products[productId].novaGems;
      addNovaGems(novaGemsGranted, this.game);
      if (this.game && this.game.showToast) {
        this.game.showToast(`+${novaGemsGranted} NOVA GEMS`, '#c084fc');
      }
      const res = { success: true, productId, novaGemsGranted };
      this.lastPurchaseResult = res;
      return res;
    }

    return { success: false, productId };
  }

  async restorePurchases() {
    if (sounds && sounds.playCardSelect) sounds.playCardSelect();
    const bridge = this.getNativeBridge();
    let nativeRestoredNoAds = false;
    let nativeRestoredStarter = false;
    let nativeRestoredGrowthFund = false;
    let nativeRestoredSeasonPass = false;
    let nativeRestoredVip = false;

    if (bridge && bridge.api) {
      this.lastNativeCall = { bridge: bridge.type, method: 'restorePurchases' };
      try {
        const resultsToProcess = [];
        if (typeof bridge.api.getPurchases === 'function') {
          const inappRes = await bridge.api.getPurchases({ productType: 'inapp' });
          if (inappRes) resultsToProcess.push(inappRes);
          try {
            const subsRes = await bridge.api.getPurchases({ productType: 'subs' });
            if (subsRes) resultsToProcess.push(subsRes);
          } catch (subErr) {
            // Some bridges or web mocks only implement inapp getPurchases
          }
        } else if (typeof bridge.api.restorePurchases === 'function') {
          const res = await bridge.api.restorePurchases();
          if (res) resultsToProcess.push(res);
        }

        for (const nativeResult of resultsToProcess) {
          const rawList = Array.isArray(nativeResult)
            ? nativeResult
            : (nativeResult && (nativeResult.purchases || nativeResult.transactions || nativeResult.products));
          if (Array.isArray(rawList)) {
            for (const item of rawList) {
              const sku = typeof item === 'string' ? item : (item && (item.productIdentifier || item.productId || item.sku || item.id));
              if (sku === 'neon_no_ads') nativeRestoredNoAds = true;
              if (sku === 'neon_starter_pack') nativeRestoredStarter = true;
              if (sku === 'neon_growth_fund') nativeRestoredGrowthFund = true;
              if (sku === 'neon_season_pass') nativeRestoredSeasonPass = true;
              if (sku === 'neon_monthly_vip') nativeRestoredVip = true;
            }
          } else if (nativeResult && nativeResult.restored) {
            if (nativeResult.noAds) nativeRestoredNoAds = true;
            if (nativeResult.starterPack) nativeRestoredStarter = true;
            if (nativeResult.growthFund) nativeRestoredGrowthFund = true;
            if (nativeResult.seasonPass) nativeRestoredSeasonPass = true;
            if (nativeResult.monthlyVip) nativeRestoredVip = true;
          }
        }
      } catch (e) {
        console.warn('[BillingManager] Native restorePurchases error:', e);
      }
    }

    const wasAlreadyNoAds = this.isNoAdsActive();
    const hasStarter = nativeRestoredStarter || localStorage.getItem('neon_starter_pack_purchased') === 'true';
    const hasNoAds = nativeRestoredNoAds || localStorage.getItem('neon_no_ads_purchased') === 'true';
    const hasGrowthFund = nativeRestoredGrowthFund || this.isGrowthFundPurchased();
    const hasSeasonPass = nativeRestoredSeasonPass || this.isSeasonPassPremiumActive();
    const hasVip = nativeRestoredVip || this.isMonthlyVipActive();

    if (hasStarter) localStorage.setItem('neon_starter_pack_purchased', 'true');
    if (hasGrowthFund) this.growthFund.unlock();
    if (hasSeasonPass) this.seasonPass.unlockPremium();
    if (nativeRestoredVip && !this.isMonthlyVipActive()) this.monthlyVip.activate(30);

    if (hasNoAds) {
      localStorage.setItem('neon_no_ads_purchased', 'true');
      localStorage.setItem('neon_no_ads', 'true');
      if (this.game) this._applyNoAdsCrystalBonusOnce(wasAlreadyNoAds);
    }

    const restoredAny = hasNoAds || hasStarter || hasGrowthFund || hasSeasonPass || hasVip;
    if (restoredAny) {
      if (this.game) {
        if (this.game.updateNoAdsUI) this.game.updateNoAdsUI();
        if (this.game.updateStarterPackUI) this.game.updateStarterPackUI();
        if (this.game.updateMonetizationUI) this.game.updateMonetizationUI();
        if (this.game.showToast) this.game.showToast(t('toast_restore_success'), '#05ffa1');
      }
      if (vibrate && vibrate.success) vibrate.success();
      return {
        restored: true,
        noAds: hasNoAds,
        starterPack: hasStarter,
        growthFund: hasGrowthFund,
        seasonPass: hasSeasonPass,
        monthlyVip: hasVip
      };
    }

    if (this.game && this.game.showToast) {
      this.game.showToast(t('toast_restore_not_found'), '#ff5500');
    }
    if (vibrate && vibrate.medium) vibrate.medium();
    return {
      restored: false,
      noAds: false,
      starterPack: false,
      growthFund: false,
      seasonPass: false,
      monthlyVip: false
    };
  }
}

if (typeof window !== 'undefined') {
  window.BillingManager = BillingManager;
  window.getNovaGems = getNovaGems;
  window.addNovaGems = addNovaGems;
  window.spendNovaGems = spendNovaGems;
}
