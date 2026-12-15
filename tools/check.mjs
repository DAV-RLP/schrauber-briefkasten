// Security self-check for the Schrauber-Briefkasten.
// Run:  node tools/check.mjs   (Node 18 or newer; works from any folder)
// Reads keys.env + secrets.env. Never prints any key.

import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnv(file) {
  const p = join(root, file)
  if (!existsSync(p)) return
  for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
    if (line.trim().startsWith('#')) continue
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (!m) continue
    process.env[m[1]] ??= m[2].replace(/^(['"])(.*)\1$/, '$2')
  }
}
loadEnv('secrets.env')
loadEnv('keys.env')

const URL_ = process.env.SUPABASE_URL
const PUB = process.env.SUPABASE_PUBLISHABLE_KEY
const SEC = process.env.SUPABASE_SECRET_KEY
for (const [name, v] of [['SUPABASE_URL', URL_], ['SUPABASE_PUBLISHABLE_KEY', PUB], ['SUPABASE_SECRET_KEY', SEC]]) {
  if (!v) { console.error(`Missing ${name} in keys.env / secrets.env`); process.exit(2) }
}

// New-style keys (sb_...) go only into "apikey"; legacy JWT keys also into Authorization.
function headers(key, extra = {}) {
  const h = { apikey: key, 'Content-Type': 'application/json', ...extra }
  if (key.startsWith('eyJ')) h.Authorization = `Bearer ${key}`
  return h
}

async function call(method, path, key, body, extra) {
  const res = await fetch(`${URL_}${path}`, {
    method,
    headers: headers(key, extra),
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: res.status, data }
}

const TAG = '__selftest__'
let failed = 0
function report(ok, label, detail = '') {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  (' + detail + ')' : ''}`)
}

try {
  // 1. Anonymous visitors must NOT be able to read.
  let r = await call('GET', '/rest/v1/feedback?select=id', PUB)
  report(r.status === 200 && Array.isArray(r.data) && r.data.length === 0,
    'anon cannot read feedback', `status ${r.status}, rows ${Array.isArray(r.data) ? r.data.length : '?'}`)

  // 2. Anonymous visitors CAN submit.
  r = await call('POST', '/rest/v1/feedback', PUB, { clip_safety: 3, favorite_route_name: TAG }, { Prefer: 'return=minimal' })
  report(r.status === 201, 'anon can submit feedback', `status ${r.status}`)

  // 3. Invalid values are rejected by the table checks.
  r = await call('POST', '/rest/v1/feedback', PUB, { clip_safety: 9, favorite_route_name: TAG }, { Prefer: 'return=minimal' })
  report(r.status === 400, 'invalid value (clip_safety = 9) is rejected', `status ${r.status}`)

  // 4. Staff-level access (secret key) can read, and sees the test row.
  r = await call('GET', `/rest/v1/feedback?select=id&favorite_route_name=eq.${TAG}`, SEC)
  report(r.status === 200 && Array.isArray(r.data) && r.data.length >= 1,
    'secret key can read feedback', `status ${r.status}, test rows ${Array.isArray(r.data) ? r.data.length : '?'}`)

  // 5. Anonymous visitors cannot delete or change anything.
  await call('DELETE', `/rest/v1/feedback?favorite_route_name=eq.${TAG}`, PUB)
  await call('PATCH', `/rest/v1/feedback?favorite_route_name=eq.${TAG}`, PUB, { clip_safety: 1 })
  r = await call('GET', `/rest/v1/feedback?select=id,clip_safety&favorite_route_name=eq.${TAG}`, SEC)
  report(r.status === 200 && Array.isArray(r.data) && r.data.length >= 1 && r.data.every(x => x.clip_safety === 3),
    'anon cannot delete or change rows')

  // 6. Self-registration is closed.
  const email = `selftest-${Date.now()}@example.com`
  r = await call('POST', '/auth/v1/signup', PUB, { email, password: 'Selftest-' + Math.random().toString(36).slice(2) + 'Aa1!' })
  report(r.status >= 400, 'sign-up with email is blocked', `status ${r.status}`)

  // 7. Anonymous sign-ins are off.
  r = await call('POST', '/auth/v1/signup', PUB, {})
  report(r.status >= 400, 'anonymous sign-in is blocked', `status ${r.status}`)
} finally {
  // Cleanup: remove test rows with the secret key.
  const c = await call('DELETE', `/rest/v1/feedback?favorite_route_name=eq.${TAG}`, SEC)
  console.log(`cleanup: status ${c.status}`)
}

console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) failed.`)
process.exit(failed === 0 ? 0 : 1)
