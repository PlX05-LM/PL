// Clé publique de vérification des licences Céréo, récupérée auprès du service en ligne
// au moment de la publication (VITE_LICENSE_PUBLIC_KEY, voir deploy-pages.yml). La clé
// secrète qui fabrique les licences ne quitte jamais le service : elles se créent depuis
// la console administrateur (#/admin).
function parse(raw: string | undefined): JsonWebKey | null {
  try {
    const jwk = raw ? (JSON.parse(raw) as JsonWebKey) : null
    return jwk && jwk.kty === 'EC' && jwk.crv === 'P-256' && jwk.x && jwk.y ? jwk : null
  } catch {
    return null
  }
}

export const PUBLIC_KEY_JWK: JsonWebKey | null = parse(import.meta.env.VITE_LICENSE_PUBLIC_KEY)
