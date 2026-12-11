# Céréo — service IA (proxy Cloudflare Worker)

Ce dossier contient le petit service qui permet à Céréo de générer des textes
par IA (ébauche biographique, texte d'une étape de cérémonie) : un « worker »
Cloudflare qui reçoit les requêtes de l'application, appelle l'API Claude
(Anthropic) avec une clé API gardée secrète côté serveur, et renvoie le texte
généré. L'application elle-même reste 100% locale — ce service n'est utilisé
que si vous choisissez d'activer la génération par IA, et seulement quand
l'appareil est en ligne (voir « Comportement hors-ligne » dans le README
principal).

**Vous seul(e) contrôlez ce service** : c'est votre compte Cloudflare, votre
clé API Anthropic, donc votre facturation. Rien n'est géré par un tiers.

Le même service sert aussi au **lien famille** (formulaire rempli par la famille depuis
son téléphone) : il conserve, pour la durée du lien, un bloc chiffré dans le navigateur
qu'il ne peut pas lire — la clé ne figure que dans le lien remis à la famille. Ces
blocs sont effacés automatiquement à l'expiration, ou dès que l'agence ferme l'accès.

## Pourquoi un serveur, et pas juste une clé API dans l'application ?

L'application est un site statique (GitHub Pages) : tout son code est
public et lisible par n'importe qui. Une clé API collée directement dans ce
code serait immédiatement récupérable et utilisable par n'importe qui,
à vos frais. Le worker sert d'intermédiaire : la clé Anthropic n'existe que
sur Cloudflare, jamais dans le navigateur ni dans le dépôt.

## Déploiement sans terminal (recommandé)

Tout se fait depuis le navigateur, en trois sites web :

1. **Anthropic** — sur [console.anthropic.com](https://console.anthropic.com), créez une clé API
   (*API Keys* → *Create Key*) et ajoutez un peu de crédit (*Billing*).
2. **Cloudflare** — créez un compte gratuit sur [dash.cloudflare.com](https://dash.cloudflare.com), puis :
   - ouvrez une fois *Workers & Pages* (Cloudflare vous fait choisir votre sous-domaine `workers.dev`) ;
   - notez l'**Account ID** (colonne de droite de la page d'accueil de votre compte) ;
   - créez un jeton : *My Profile* → *API Tokens* → *Create Token* → modèle
     **Edit Cloudflare Workers** → *Continue to summary* → *Create Token*.
3. **GitHub** — dans le dépôt, *Settings* → *Secrets and variables* → *Actions* →
   *New repository secret*, et créez ces quatre secrets :

   | Nom | Valeur |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | le jeton Cloudflare |
   | `CLOUDFLARE_ACCOUNT_ID` | l'Account ID Cloudflare |
   | `ANTHROPIC_API_KEY` | la clé API Anthropic (`sk-ant-…`) |
   | `ADMIN_PASSWORD` | le mot de passe de votre console administrateur (au moins 10 caractères, à ne communiquer à personne) |

Puis *Actions* → **Déploiement du service IA** → *Run workflow*. Rien à saisir dans
Céréo : chaque poste accède au service avec sa licence, créée depuis la console
administrateur (`#/admin`). Le service se redéploie ensuite tout seul à chaque
modification du dossier `worker/` sur `main`.

## Déploiement en ligne de commande (alternative)

Prérequis : un compte Cloudflare (gratuit — l'usage de ce worker reste très
en dessous du palier payant) et une clé API sur [console.anthropic.com](https://console.anthropic.com).

```bash
cd worker
npm install

# Connecte ce terminal à votre compte Cloudflare (ouvre une page web)
npx wrangler login

# Crée l'espace de stockage utilisé pour limiter les abus (comptage de
# requêtes par adresse IP). La commande affiche un id à copier.
npx wrangler kv namespace create RATE_LIMIT
```

Collez l'`id` renvoyé dans `wrangler.toml`, à la place de
`REMPLACER_PAR_L_ID_RENVOYE_PAR_WRANGLER`.

```bash
# Clé API Anthropic (jamais écrite dans un fichier du dépôt)
npx wrangler secret put ANTHROPIC_API_KEY

# Mot de passe de la console administrateur (création des licences) :
# au moins 10 caractères, à garder pour vous.
npx wrangler secret put ADMIN_PASSWORD

# Déploiement
npm run deploy
```

La commande affiche une URL du type `https://cereo-ai-proxy.<votre-compte>.workers.dev`
— c'est l'« adresse du service IA » à coller dans les Paramètres de
l'application, avec le jeton choisi ci-dessus.

## Coûts

Deux factures séparées, toutes deux sous votre compte :
- **Cloudflare Workers** : gratuit jusqu'à 100 000 requêtes/jour, largement
  suffisant pour cet usage.
- **API Anthropic** : facturée à l'usage réel (au token). Une ébauche
  biographique ou un texte d'étape coûte l'équivalent de quelques centimes.
  Pensez à intégrer ce coût dans le prix de votre prestation si vous le
  répercutez à vos clients.

**Lien famille et offre gratuite Cloudflare** : chaque enregistrement de la famille est
une écriture dans l'espace de stockage, et l'offre gratuite en autorise 1 000 par jour
(les réponses sont regroupées toutes les quelques secondes, soit quelques dizaines
d'écritures par famille). Au-delà d'une dizaine de familles actives par jour, passez au
forfait Workers Paid (5 $/mois, un million d'écritures par mois).

**Photos et vidéos envoyées par la famille** : elles sont stockées (chiffrées) dans le
même espace, en morceaux de 20 Mo, 600 Mo au plus par lien, et effacées à la fermeture
ou à l'expiration du lien. L'offre gratuite plafonne le stockage total à 1 Go : quelques
familles qui envoient des vidéos en même temps suffisent à l'atteindre. Pour un usage
réel, passez à Workers Paid (stockage inclus puis 0,50 $/Go/mois).

## Protection contre les abus

- **Accès par licence** : chaque poste envoie sa clé d'activation, dont le
  service vérifie la signature avec sa propre clé (`src/signingKey.ts`). Une clé
  bricolée, modifiée ou expirée est refusée avant d'atteindre l'API Anthropic.
- **Quota par licence** : `LICENSE_MONTHLY_AI_LIMIT` rédactions par mois et par
  poste (150 par défaut) ; les échecs ne sont pas décomptés.
- **Suspendre une licence** (impayé, clé diffusée) : depuis la console
  administrateur de Céréo (`#/admin`), bouton « Suspendre ».
- **Console administrateur** : protégée par le secret `ADMIN_PASSWORD` ; fermée
  tant qu'il n'est pas défini.
- **Limites globales** : `RATE_LIMIT_PER_HOUR` par adresse IP (30 par défaut) et
  `DAILY_AI_LIMIT` toutes licences confondues (2000 par jour par défaut), filet de
  sécurité de la facture.

## Origines autorisées (CORS)

Par défaut, seules ces origines peuvent appeler le service depuis un
navigateur : `https://plx05-lm.github.io` et les serveurs de développement
locaux (`localhost:5173`, `4173`, `4321`). Pour ajouter un domaine (marque
blanche, domaine personnalisé…), définissez la variable `ALLOWED_ORIGINS`
(liste séparée par des virgules) dans `wrangler.toml` ou via
`npx wrangler secret put ALLOWED_ORIGINS`.

## Développement local

```bash
npm run dev
```

Crée un fichier `.dev.vars` (jamais commité, voir `.gitignore`) avec :

```
ANTHROPIC_API_KEY=sk-ant-...
ADMIN_PASSWORD=un-mot-de-passe-de-test
```

## Mettre à jour le service après une modification

```bash
npm run deploy
```

L'URL ne change pas — rien à reconfigurer côté application.
