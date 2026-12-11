import { loadAppSettings, type AppSettings } from './appSettings'

/**
 * Accès au service en ligne de Céréo (IA, lien famille). Par défaut, c'est la licence de
 * l'agence qui ouvre l'accès : le service vérifie sa signature, compte les rédactions de
 * cette licence et peut la suspendre. Rien à configurer sur le poste. Le jeton
 * d'application des Paramètres avancés reste possible pour un service personnel.
 */
let licenceToken: string | null = null

export function setServiceLicence(token: string | null) {
  licenceToken = token
}

/** Adresse du service : celle de la version publiée (réglage de développement à défaut). */
export function serviceEndpoint(settings: AppSettings = loadAppSettings()): string {
  const builtIn = (import.meta.env.VITE_SERVICE_URL ?? '').trim()
  return (builtIn || settings.aiEndpointUrl.trim()).replace(/\/+$/, '')
}

/** En-têtes d'accès : la licence de ce poste, ou null s'il n'en a pas. */
export function serviceHeaders(): Record<string, string> | null {
  return licenceToken ? { 'X-Licence': licenceToken } : null
}

export function isServiceConfigured(settings: AppSettings = loadAppSettings()): boolean {
  return Boolean(serviceEndpoint(settings) && serviceHeaders())
}
