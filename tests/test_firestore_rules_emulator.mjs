// ==============================================================================
// FIRESTORE SECURITY RULES — LIVE EMULATOR VERIFICATION SUITE
// Run via: firebase emulators:exec --only firestore "node tests/test_firestore_rules_emulator.mjs"
// Uses unsigned Emulator JWTs against the local Firestore Emulator REST API.
// ==============================================================================

import assert from 'node:assert/strict';

const HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!HOST) {
  console.error('FIRESTORE_EMULATOR_HOST is not set. Run via `firebase emulators:exec --only firestore ...`');
  process.exit(1);
}

const PROJECT_ID = process.env.GCLOUD_PROJECT || 'neon-space-survivor';
const BASE_URL = `http://${HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

function makeEmulatorJwt(uid) {
  if (!uid) return null;
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({
    iss: `https://securetoken.google.com/${PROJECT_ID}`,
    aud: PROJECT_ID,
    auth_time: now,
    user_id: uid,
    sub: uid,
    iat: now,
    exp: now + 3600,
    firebase: { identities: {}, sign_in_provider: 'anonymous' }
  })).toString('base64url');
  return `${header}.${payload}.`;
}

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) return { arrayValue: { values: val.map(toFirestoreValue) } };
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) fields[k] = toFirestoreValue(v);
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function toDocBody(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) fields[k] = toFirestoreValue(v);
  return JSON.stringify({ fields });
}

async function req(method, path, uid, bodyObj = null) {
  const headers = {};
  const jwt = makeEmulatorJwt(uid);
  if (jwt) headers.Authorization = `Bearer ${jwt}`;
  if (bodyObj) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE_URL}/${path}`, {
    method,
    headers,
    body: bodyObj ? toDocBody(bodyObj) : undefined
  });
  const text = await res.text();
  return { status: res.status, ok: res.ok, text };
}

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(`         ${err.message}`);
    failed++;
  }
}

console.log('='.repeat(78));
console.log(` FIRESTORE RULES EMULATOR SUITE (${HOST} / ${PROJECT_ID})`);
console.log('='.repeat(78));

const nowMs = Date.now();

// 1. Storm Leaderboard
await test('1.1: Owner can create valid leaderboard_storm entry', async () => {
  const r = await req('PATCH', 'leaderboard_storm/userA', 'userA', {
    uid: 'userA', name: 'ACE_PILOT', ship: 'cyberpunk', score: 12000, level: 5, stars: 10, country: 'TR', updatedAt: nowMs
  });
  assert.equal(r.status, 200, r.text);
});

await test('1.2: Owner can update leaderboard_storm with higher monotonic score', async () => {
  const r = await req('PATCH', 'leaderboard_storm/userA', 'userA', {
    uid: 'userA', name: 'ACE_PILOT', ship: 'cyberpunk', score: 25000, level: 8, stars: 15, country: 'TR', updatedAt: nowMs
  });
  assert.equal(r.status, 200, r.text);
});

await test('1.3: Owner CANNOT downgrade leaderboard_storm score', async () => {
  const r = await req('PATCH', 'leaderboard_storm/userA', 'userA', {
    uid: 'userA', name: 'ACE_PILOT', ship: 'cyberpunk', score: 5000, level: 8, stars: 15, country: 'TR', updatedAt: nowMs
  });
  assert.equal(r.status, 403, `Expected 403, got ${r.status}: ${r.text}`);
});

await test('1.4: Owner CANNOT submit forged score > 25,000,000', async () => {
  const r = await req('PATCH', 'leaderboard_storm/userA', 'userA', {
    uid: 'userA', name: 'HACKER', ship: 'cyberpunk', score: 50000000, updatedAt: nowMs
  });
  assert.equal(r.status, 403, `Expected 403, got ${r.status}: ${r.text}`);
});

await test('1.5: Another user CANNOT overwrite userA storm entry', async () => {
  const r = await req('PATCH', 'leaderboard_storm/userA', 'userB', {
    uid: 'userA', name: 'HIJACK', ship: 'cyberpunk', score: 99999, updatedAt: nowMs
  });
  assert.equal(r.status, 403, `Expected 403, got ${r.status}: ${r.text}`);
});

// 2. Campaign Leaderboard
await test('2.1: Owner can create & monotonically advance leaderboard_campaign entry', async () => {
  const r1 = await req('PATCH', 'leaderboard_campaign/userA', 'userA', {
    uid: 'userA', name: 'ACE_PILOT', ship: 'vortex', level: 5, stars: 12, country: 'TR', updatedAt: nowMs
  });
  assert.equal(r1.status, 200, r1.text);
  const r2 = await req('PATCH', 'leaderboard_campaign/userA', 'userA', {
    uid: 'userA', name: 'ACE_PILOT', ship: 'vortex', level: 6, stars: 15, country: 'TR', updatedAt: nowMs
  });
  assert.equal(r2.status, 200, r2.text);
});

await test('2.2: Owner CANNOT exceed 38 campaign chapters or downgrade stars', async () => {
  const rOver = await req('PATCH', 'leaderboard_campaign/userA', 'userA', {
    uid: 'userA', name: 'ACE_PILOT', ship: 'vortex', level: 39, stars: 15, updatedAt: nowMs
  });
  assert.equal(rOver.status, 403, `Expected 403 for level 39, got ${rOver.status}`);
  const rDown = await req('PATCH', 'leaderboard_campaign/userA', 'userA', {
    uid: 'userA', name: 'ACE_PILOT', ship: 'vortex', level: 7, stars: 10, updatedAt: nowMs
  });
  assert.equal(rDown.status, 403, `Expected 403 for star downgrade, got ${rDown.status}`);
});

// 3. Cloud Saves
await test('3.1: Owner can write & get cloud_saves; stranger is denied', async () => {
  const w = await req('PATCH', 'cloud_saves/userA', 'userA', {
    uid: 'userA', saveData: '{"crystals":1200}', updatedAt: nowMs, version: '1.8.47'
  });
  assert.equal(w.status, 200, w.text);
  const ownGet = await req('GET', 'cloud_saves/userA', 'userA');
  assert.equal(ownGet.status, 200, ownGet.text);
  const otherGet = await req('GET', 'cloud_saves/userA', 'userB');
  assert.equal(otherGet.status, 403, `Expected 403 for stranger get, got ${otherGet.status}`);
});

// 4. Referrals
await test('4.1: Invitee can create valid referral for another referrer, but self-referral is blocked', async () => {
  const selfRef = await req('PATCH', 'referrals/ref_self', 'userB', {
    referrerUid: 'userB', inviteeUid: 'userB', code: 'ACE1234', createdAt: nowMs
  });
  assert.equal(selfRef.status, 403, `Expected 403 for self-referral, got ${selfRef.status}`);

  const validRef = await req('PATCH', 'referrals/ref_valid_1', 'userB', {
    referrerUid: 'userA', inviteeUid: 'userB', code: 'ACE1234', createdAt: nowMs
  });
  assert.equal(validRef.status, 200, validRef.text);

  const tamper = await req('PATCH', 'referrals/ref_valid_1', 'userB', {
    referrerUid: 'userA', inviteeUid: 'userB', code: 'ACE9999', createdAt: nowMs
  });
  assert.equal(tamper.status, 403, `Expected 403 for referral update, got ${tamper.status}`);
});

// 5. App Config & Fallback Deny
await test('5.1: app_config is read-only & arbitrary collections are denied', async () => {
  const wCfg = await req('PATCH', 'app_config/latest', 'userA', { minVersion: '1.0.0' });
  assert.equal(wCfg.status, 403, `Expected 403 for app_config write, got ${wCfg.status}`);
  const wHack = await req('PATCH', 'secret_admin/doc1', 'userA', { pwn: true });
  assert.equal(wHack.status, 403, `Expected 403 for fallback deny, got ${wHack.status}`);
});

console.log('='.repeat(78));
console.log(` FIRESTORE RULES EMULATOR RESULT: ${passed} PASSED, ${failed} FAILED`);
console.log('='.repeat(78));
process.exit(failed > 0 ? 1 : 0);
