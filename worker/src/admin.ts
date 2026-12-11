/**
 * Console administrateur de l'éditeur : création des licences des agences, liste,
 * suspension et rétablissement. Protégée par le mot de passe administrateur (secret
 * ADMIN_PASSWORD du service), avec blocage après 10 essais ratés par heure.
 *
 *   GET  /licence-public-key            clé publique des licences (publique)
 *   GET  /admin/licences                liste des licences
 *   POST /admin/licences                { customer, seats, months|null } → nouvelle clé
 *   POST /admin/licences/<id>/revoke    suspend une licence
 *   POST /admin/licences/<id>/restore   la rétablit
 */
import { readTextCapped, sameSecret } from './secret'
import { publicJwk, signKey } from './signingKey'

export interface AdminEnv {
  RATE_LIMIT: KVNamespace
  /** Mot de passe de la console administrateur. Sans lui, la console est fermée. */
  ADMIN_PASSWORD?: string
}

interface LicenceMeta {
  id: string
  customer: string
  seats: number
  issuedAt: number
  expiresAt?: number
  token: string
}

type Json = (data: unknown, status: number) => Response

const INDEX_KEY = 'lic-index'
const MAX_FAILURES_PER_HOUR = 10
const MAX_GLOBAL_FAILURES_PER_HOUR = 50

const b64url = (bytes: Uint8Array) => {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function handlePublicKey(env: AdminEnv, json: Json): Promise<Response> {
  return json({ jwk: await publicJwk(env) }, 200)
}

async function authorized(request: Request, env: AdminEnv): Promise<'ok' | 'closed' | 'locked' | 'denied'> {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 10) return 'closed'
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
  const hour = Math.floor(Date.now() / 3_600_000)
  const failKey = `adm-fail:${ip}:${hour}`
  // Attaque répartie sur de nombreuses adresses : au-delà de 50 échecs par heure, toutes
  // adresses confondues, la console se ferme pour l'heure.
  const globalKey = `adm-fail-all:${hour}`
  const [failures, allFailures] = (await Promise.all([env.RATE_LIMIT.get(failKey), env.RATE_LIMIT.get(globalKey)])).map((v) =>
    Number(v ?? '0'),
  )
  if (failures >= MAX_FAILURES_PER_HOUR || allFailures >= MAX_GLOBAL_FAILURES_PER_HOUR) return 'locked'
  if (await sameSecret(request.headers.get('X-Admin-Password'), env.ADMIN_PASSWORD)) return 'ok'
  await Promise.all([
    env.RATE_LIMIT.put(failKey, String(failures + 1), { expirationTtl: 3700 }),
    env.RATE_LIMIT.put(globalKey, String(allFailures + 1), { expirationTtl: 3700 }),
  ])
  return 'denied'
}

async function readIndex(env: AdminEnv): Promise<string[]> {
  return (await env.RATE_LIMIT.get<string[]>(INDEX_KEY, 'json')) ?? []
}

async function issue(env: AdminEnv, customer: string, seats: number, months: number | null): Promise<LicenceMeta> {
  const issuedAt = Date.now()
  const payload: Record<string, unknown> = { customer, seats, issuedAt, id: crypto.randomUUID() }
  if (months) {
    const end = new Date(issuedAt)
    end.setUTCMonth(end.getUTCMonth() + months)
    end.setUTCHours(22, 59, 59, 0)
    payload.expiresAt = end.getTime()
  }
  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await signKey(env), bytes)
  const meta: LicenceMeta = {
    id: payload.id as string,
    customer,
    seats,
    issuedAt,
    expiresAt: payload.expiresAt as number | undefined,
    token: `CEREO-${b64url(bytes)}.${b64url(new Uint8Array(sig))}`,
  }
  await env.RATE_LIMIT.put(`lic-meta:${meta.id}`, JSON.stringify(meta))
  const index = await readIndex(env)
  index.unshift(meta.id)
  await env.RATE_LIMIT.put(INDEX_KEY, JSON.stringify(index.slice(0, 2000)))
  return meta
}

export async function handleAdmin(request: Request, env: AdminEnv, path: string, json: Json): Promise<Response> {
  const auth = await authorized(request, env)
  if (auth === 'closed') return json({ error: "Console fermée : le mot de passe administrateur n'est pas configuré sur le service." }, 503)
  if (auth === 'locked') return json({ error: 'Trop d’essais ratés : réessayez dans une heure.' }, 429)
  if (auth === 'denied') return json({ error: 'Mot de passe administrateur incorrect.' }, 401)

  if (path === '/admin/licences' && request.method === 'GET') {
    const month = new Date().toISOString().slice(0, 7)
    const ids = await readIndex(env)
    const licences = await Promise.all(
      ids.slice(0, 300).map(async (id) => {
        const [meta, revoked, used] = await Promise.all([
          env.RATE_LIMIT.get<LicenceMeta>(`lic-meta:${id}`, 'json'),
          env.RATE_LIMIT.get(`lic-revoked:${id}`),
          env.RATE_LIMIT.get(`lic-ai:${id}:${month}`),
        ])
        return meta ? { ...meta, revoked: Boolean(revoked), aiUsedThisMonth: Number(used ?? '0') } : null
      }),
    )
    return json({ licences: licences.filter(Boolean) }, 200)
  }

  if (path === '/admin/licences' && request.method === 'POST') {
    const text = await readTextCapped(request, 4096)
    let body: { customer?: unknown; seats?: unknown; months?: unknown } = {}
    try {
      const parsed: unknown = JSON.parse(text ?? '')
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('forme')
      body = parsed as typeof body
    } catch {
      return json({ error: 'Demande illisible.' }, 400)
    }
    const customer =
      typeof body.customer === 'string' ? body.customer.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120) : ''
    const seats = Number(body.seats)
    const months = body.months === null || body.months === undefined ? null : Number(body.months)
    if (!customer) return json({ error: "Indiquez le nom de l'agence." }, 400)
    if (!Number.isInteger(seats) || seats < 1 || seats > 100) return json({ error: 'Nombre de postes entre 1 et 100.' }, 400)
    if (months !== null && (!Number.isInteger(months) || months < 1 || months > 60)) {
      return json({ error: 'Durée entre 1 et 60 mois, ou sans fin.' }, 400)
    }
    return json({ licence: await issue(env, customer, seats, months) }, 201)
  }

  const action = path.match(/^\/admin\/licences\/([A-Za-z0-9-]{8,64})\/(revoke|restore)$/)
  if (action && request.method === 'POST') {
    const [, id, verb] = action
    if (!(await env.RATE_LIMIT.get(`lic-meta:${id}`))) return json({ error: 'Licence introuvable.' }, 404)
    if (verb === 'revoke') await env.RATE_LIMIT.put(`lic-revoked:${id}`, '1')
    else await env.RATE_LIMIT.delete(`lic-revoked:${id}`)
    return json({ ok: true }, 200)
  }

  return json({ error: 'Route inconnue.' }, 404)
}
