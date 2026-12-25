// Security assertions: auth, RBAC, multi-tenant isolation, patient ownership.
// Run against the running API: npm run test:api
const BASE = 'http://localhost:4000/api/v1';
let failures = 0;

function assert(cond, msg) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!cond) failures++;
}

async function req(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let j = null;
  try { j = await r.json(); } catch { /* ignore */ }
  return { status: r.status, j };
}

const login = async (tenantSlug, email) =>
  (await req('POST', '/auth/login', { body: { tenantSlug, email, password: 'Password123!' } })).j?.data?.accessToken;

const apollo = await login('apollo', 'admin@apollo.lifecare.dev');
const yashoda = await login('yashoda', 'admin@yashoda.lifecare.dev');
assert(!!apollo && !!yashoda, 'admins can log in for apollo & yashoda');

// --- authentication ---
assert((await req('GET', '/patients')).status === 401, 'no token -> 401');
assert((await req('GET', '/patients', { token: 'bad.token.value' })).status === 401, 'invalid token -> 401');

// --- multi-tenant isolation ---
const apolloPatientId = (await req('GET', '/patients?pageSize=1', { token: apollo })).j?.data?.[0]?.id;
assert(!!apolloPatientId, 'apollo admin can list own patients');
assert((await req('GET', `/patients/${apolloPatientId}`, { token: apollo })).status === 200, 'apollo admin reads own-tenant patient -> 200');
assert((await req('GET', `/patients/${apolloPatientId}`, { token: yashoda })).status === 404, 'yashoda admin reading apollo patient -> 404 (isolation)');

// --- tenant mismatch in body rejected ---
const mismatch = await req('POST', '/patients', { token: apollo, body: { tenantId: 'some-other-tenant', name: 'X', email: `mm${Date.now()}@a.com` } });
assert(mismatch.status === 403, 'client-supplied mismatching tenantId -> 403');

// --- RBAC: register a PATIENT, verify it cannot do privileged things ---
const pemail = `pat${Date.now()}@apollo.example.com`;
const reg = await req('POST', '/auth/register', { body: { tenantSlug: 'apollo', name: 'Pat', email: pemail, password: 'Password123!', confirmPassword: 'Password123!', role: 'PATIENT' } });
const ptoken = reg.j?.data?.accessToken;
assert(!!ptoken, 'patient can self-register');
assert((await req('POST', '/doctors', { token: ptoken, body: { name: 'x', email: `d${Date.now()}@a.com`, specialization: 'x' } })).status === 403, 'patient creating doctor -> 403 (RBAC)');

// --- patient has no access to the patients collection at all (no patients:read) ---
assert((await req('GET', `/patients/${apolloPatientId}`, { token: ptoken })).status === 403, "patient reading another patient's record -> 403 (no permission)");
assert((await req('GET', '/patients', { token: ptoken })).status === 403, 'patient listing all patients -> 403 (no permission)');

// --- patient resource ownership on endpoints they CAN read (appointments, billing) ---
const apolloApptId = (await req('GET', '/appointments?pageSize=1', { token: apollo })).j?.data?.[0]?.id;
if (apolloApptId) {
  assert((await req('GET', `/appointments/${apolloApptId}`, { token: ptoken })).status === 404, "patient reading another patient's appointment -> 404 (ownership)");
}
const apList = await req('GET', '/appointments', { token: ptoken });
assert(apList.status === 200 && Array.isArray(apList.j?.data) && apList.j.data.length === 0, 'patient appointment list scoped to self only');
const bList = await req('GET', '/billing/invoices', { token: ptoken });
assert(bList.status === 200 && Array.isArray(bList.j?.data) && bList.j.data.length === 0, 'patient invoice list scoped to self only');

// --- privilege escalation blocked ---
const esc = await req('POST', '/auth/register', { body: { tenantSlug: 'apollo', name: 'Esc', email: `esc${Date.now()}@a.com`, password: 'Password123!', confirmPassword: 'Password123!', role: 'HOSPITAL_ADMIN' } });
assert(esc.status === 422 || esc.status === 400, 'cannot self-register as HOSPITAL_ADMIN -> rejected');

console.log(`\n${failures === 0 ? '✅ ALL SECURITY CHECKS PASSED' : `❌ ${failures} CHECK(S) FAILED`}`);
process.exit(failures ? 1 : 0);
