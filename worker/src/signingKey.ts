/**
 * Clé de signature des licences Céréo. Elle est créée par le service lui-même la première
 * fois qu'on la demande, puis conservée dans son espace de stockage Cloudflare : la partie
 * secrète ne quitte jamais le service. Seule la partie publique est diffusée (application,
 * vérification hors-ligne).
 */

export interface SigningEnv {
  RATE_LIMIT: KVNamespace
}

interface StoredKey {
  privateJwk: JsonWebKey
  publicJwk: JsonWebKey
  createdAt: number
}

const STORE_KEY = 'admin:signing-key'
const ALGO = { name: 'ECDSA', namedCurve: 'P-256' } as const

let cache: { stored: StoredKey; priv?: CryptoKey; pub?: CryptoKey } | null = null

async function stored(env: SigningEnv): Promise<StoredKey> {
  if (cache) return cache.stored
  let value = await env.RATE_LIMIT.get<StoredKey>(STORE_KEY, 'json')
  if (!value) {
    const pair = (await crypto.subtle.generateKey(ALGO, true, ['sign', 'verify'])) as CryptoKeyPair
    const privateJwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey
    const full = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as JsonWebKey
    const publicJwk: JsonWebKey = { kty: full.kty, crv: full.crv, x: full.x, y: full.y }
    value = { privateJwk, publicJwk, createdAt: Date.now() }
    await env.RATE_LIMIT.put(STORE_KEY, JSON.stringify(value))
    // Deux créations simultanées : on relit pour que tout le monde garde la même clé.
    value = (await env.RATE_LIMIT.get<StoredKey>(STORE_KEY, 'json')) ?? value
  }
  cache = { stored: value }
  return value
}

export async function publicJwk(env: SigningEnv): Promise<JsonWebKey> {
  return (await stored(env)).publicJwk
}

export async function verifyKey(env: SigningEnv): Promise<CryptoKey> {
  const s = await stored(env)
  if (!cache?.pub) cache = { ...cache!, pub: await crypto.subtle.importKey('jwk', s.publicJwk, ALGO, false, ['verify']) }
  return cache.pub!
}

export async function signKey(env: SigningEnv): Promise<CryptoKey> {
  const s = await stored(env)
  if (!cache?.priv) cache = { ...cache!, priv: await crypto.subtle.importKey('jwk', s.privateJwk, ALGO, false, ['sign']) }
  return cache.priv!
}
