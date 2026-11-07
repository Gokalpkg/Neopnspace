import { describe, it } from 'node:test';
import assert from 'node:assert';

// Mock browser environment for headless Node.js testing
const storage = {};
globalThis.localStorage = {
  getItem: (k) => (k in storage ? storage[k] : null),
  setItem: (k, v) => { storage[k] = String(v); },
  removeItem: (k) => { delete storage[k]; },
  clear: () => { Object.keys(storage).forEach(k => delete storage[k]); }
};

let vibrationCalls = [];

const mockNavigator = {
  vibrate: (pattern) => {
    vibrationCalls.push(pattern);
    return true;
  }
};

try {
  Object.defineProperty(globalThis, 'navigator', {
    value: mockNavigator,
    configurable: true,
    writable: true
  });
} catch (e) {
  // If navigator cannot be overridden on globalThis, attach to window
}

globalThis.window = {
  localStorage: globalThis.localStorage,
  navigator: mockNavigator,
  Capacitor: {
    Plugins: {
      Haptics: {
        impact: (opts) => { vibrationCalls.push(opts); },
        vibrate: (opts) => { vibrationCalls.push(opts); },
        notification: (opts) => { vibrationCalls.push(opts); }
      }
    }
  }
};

const { vibrate } = await import('../src/vibration.js');
const { sounds } = await import('../src/audio.js');

describe('Sound and Vibration Zero/Off State Verification', () => {

  it('V1: Vibration can be set to 0 and disables enabled flag', () => {
    vibrate.setLevel(4);
    assert.strictEqual(vibrate.level, 4);
    assert.strictEqual(vibrate.enabled, true);

    vibrate.setLevel(0);
    assert.strictEqual(vibrate.level, 0);
    assert.strictEqual(vibrate.enabled, false);
    assert.strictEqual(localStorage.getItem('neon_vibrate_level'), '0');
    assert.strictEqual(localStorage.getItem('neon_vibration_enabled'), 'false');
  });

  it('V2: When vibration is 0, all vibration methods are completely silent (0 haptic calls)', () => {
    vibrate.setLevel(0);
    vibrationCalls = [];

    vibrate.hit();
    vibrate.light();
    vibrate.medium();
    vibrate.heavy();
    vibrate.success();

    assert.strictEqual(vibrationCalls.length, 0, 'No vibration calls must occur when level is 0');
  });

  it('V3: stepLevel(-1) from 1 drops to 0, and from 0 wraps to 8', () => {
    vibrate.setLevel(1);
    assert.strictEqual(vibrate.level, 1);

    const stepDownToZero = vibrate.stepLevel(-1);
    assert.strictEqual(stepDownToZero, 0);
    assert.strictEqual(vibrate.level, 0);
    assert.strictEqual(vibrate.enabled, false);

    const stepDownFromZero = vibrate.stepLevel(-1);
    assert.strictEqual(stepDownFromZero, 8);
    assert.strictEqual(vibrate.level, 8);
    assert.strictEqual(vibrate.enabled, true);
  });

  it('V4: toggle() cleanly flips between 0 (OFF) and previous/max level', () => {
    vibrate.setLevel(6);
    assert.strictEqual(vibrate.level, 6);

    vibrate.toggle(); // Turn off
    assert.strictEqual(vibrate.level, 0);
    assert.strictEqual(vibrate.enabled, false);

    vibrate.toggle(); // Restore
    assert.strictEqual(vibrate.level, 6);
    assert.strictEqual(vibrate.enabled, true);
  });

  it('S1: Sound engine can be set to 0 and sets isMuted to true', () => {
    sounds.setLevel(5);
    assert.strictEqual(sounds.audioLevel, 5);
    assert.strictEqual(sounds.isMuted, false);

    sounds.setLevel(0);
    assert.strictEqual(sounds.audioLevel, 0);
    assert.strictEqual(sounds.isMuted, true);
    assert.strictEqual(localStorage.getItem('neon_audio_level'), '0');
  });

  it('S2: Sound stepLevel(-1) from 1 steps to 0 and mutes', () => {
    sounds.setLevel(1);
    assert.strictEqual(sounds.audioLevel, 1);

    sounds.stepLevel(-1);
    assert.strictEqual(sounds.audioLevel, 0);
    assert.strictEqual(sounds.isMuted, true);
  });

  it('S3: Sound toggleMute() toggles between 0 and restored level', () => {
    sounds.setLevel(7);
    sounds.toggleMute(); // Mutes to 0
    assert.strictEqual(sounds.audioLevel, 0);
    assert.strictEqual(sounds.isMuted, true);

    sounds.toggleMute(); // Restores to 7
    assert.strictEqual(sounds.audioLevel, 7);
    assert.strictEqual(sounds.isMuted, false);
  });
});
