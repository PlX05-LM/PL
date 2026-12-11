# Céréo — logiciel de régie pour maîtres de cérémonie

Application web (PC et tablette) pensée pour les maîtres de cérémonie du funéraire : elle permet de préparer le déroulé d'une cérémonie, d'y associer musiques et photos, puis de la piloter en direct le jour J.

## Fonctionnalités

- **Accueil en trois modules** : la page d'accueil suit le parcours d'un dossier — **1 · Rencontre avec la famille**, **2 · Conception de la cérémonie**, **3 · Régie de cérémonie** — avec, pour chaque module, le nombre de dossiers qui y attendent, et la liste des dossiers à venir avec leur avancement. Un clic sur un dossier le rouvre directement dans le bon module.
- **Module Rencontre** : un entretien guidé en dix rubriques (le dossier, sa vie, son portrait, souvenirs, le ton, prises de parole, musiques, photos, gestes symboliques, options et accords), avec des conseils d'entretien et l'avancement rubrique par rubrique. Ce qui existe déjà dans la fiche ou la biographie y est enregistré directement, sans double saisie. Un déroulé se construit en direct à partir des réponses, et l'éloge s'écrit sous les yeux du maître de cérémonie pendant l'entretien (« Lire l'éloge »). Valider la rencontre crée le déroulé avec **toutes ses étapes déjà rédigées** — mot d'accueil adapté au ton souhaité, éloge complet, annonce de chaque prise de parole et de chaque geste symbolique, remerciements — et ouvre la conception : il ne reste qu'à relire et corriger. Les notes, prises en style télégraphique, sont posées dans des tournures qui les accueillent telles quelles, avec les accords selon le genre ; les sujets à aborder avec délicatesse ne figurent jamais dans les textes, seulement dans les notes de l'étape. Si la génération par IA est configurée, l'éloge est rédigé par l'IA (avec interdiction d'évoquer ces sujets) ; sinon, ou hors-ligne, le générateur local s'en charge. Un déroulé existant n'est jamais écrasé.
- **Lien famille** : depuis la Rencontre, le conseiller crée un lien personnel et temporaire (3, 7 ou 14 jours) à envoyer par SMS ou e-mail. La famille remplit elle-même, depuis son téléphone et sans compte, les rubriques qu'elle souhaite (l'organisation de la cérémonie et les notes du maître de cérémonie lui restent invisibles) ; plusieurs proches peuvent remplir le même lien en même temps sans s'écraser. Les réponses arrivent dans la Rencontre et s'importent en un clic, sans rien effacer de ce que l'agence a noté. Les proches peuvent aussi **envoyer des photos, une vidéo (300 Mo max), des documents (PDF, Word… 20 Mo max) et écrire des textes** (discours, poème, lettre) : à l'import, les photos et vidéos rejoignent la cérémonie, les textes deviennent des étapes du déroulé, les documents se téléchargent depuis la Rencontre. Le contenu est **chiffré dans le téléphone** (AES-256) avec une clé qui ne voyage que dans le lien : le service en ligne ne stocke qu'un bloc illisible, effacé automatiquement à l'expiration ou dès que l'agence ferme l'accès. Nécessite le service en ligne (voir `worker/README.md`).
- **QR code et version papier** : le lien famille s'affiche aussi en QR code, à scanner sur place à l'agence ; un questionnaire papier (mêmes rubriques, lignes à remplir, cases à cocher) s'imprime depuis la Rencontre pour les familles qui préfèrent écrire à la main — il fonctionne sans connexion.
- **Fonctionnalités indisponibles signalées** : sans service en ligne configuré, la rédaction par IA et le lien famille s'affichent « Indisponible » avec le chemin pour les activer ; les fonctionnalités annoncées mais pas encore prêtes (coffret souvenir, livre d'or par QR code, livret imprimé, suivi de l'IA par agence) apparaissent avec la mention « Bientôt ».
- **Module Conception → Régie** : depuis l'éditeur, « Envoyer en régie » range la cérémonie dans le module Régie ; « Retirer de la régie » la renvoie en conception.
- **Cérémonies** : fiche défunt/famille, type de cérémonie, date/lieu, et un déroulé (timeline) découpé en étapes avec un texte à lire pour chacune.
- **Biographie du défunt** : une page dédiée, pensée comme un guide d'entretien avec la famille, pour recueillir tout ce qui donne du relief à un éloge — état civil, scolarité, vie professionnelle et engagements, conjoint(e)/enfants/petits-enfants, mais aussi portrait et personnalité (traits de caractère, une phrase qu'il/elle répétait, un objet ou une odeur associée, ce dont il/elle était fier(ère), une valeur qui le/la guidait), anecdotes, et le regard croisé de ses proches (conjoint, enfants, amis, collègues). Un bouton assemble une première ébauche de texte à partir de ces informations, avec les bons accords grammaticaux et élisions selon le genre renseigné ; chaque phrase est choisie parmi plusieurs formulations pour varier le style et le vocabulaire — cliquer sur « régénérer » propose alors une autre tournure sans changer les informations saisies. Ce générateur local fonctionne entièrement hors-ligne, y compris en cimetière sans réseau. Un second bouton, optionnel, permet de générer une ébauche par IA (voir « Génération de texte par IA » ci-dessous) pour un texte plus librement rédigé.
- **Génération de texte par IA (optionnelle)** : en complément du générateur local, un bouton « 🤖 Générer avec l'IA » sur la page Biographie et sur chaque étape du déroulé envoie les informations saisies à un service en ligne pour produire un texte rédigé par IA. Nécessite une connexion internet et une configuration préalable (voir plus bas) ; en son absence ou hors-ligne, l'application le signale clairement et le générateur local reste disponible — jamais de blocage.
- **Musiques et photos propres à chaque cérémonie** : les fichiers importés (MP3, WAV, M4A…, photos) sont directement gérés depuis l'éditeur de la cérémonie et n'appartiennent qu'à elle — une nouvelle cérémonie démarre toujours avec une photothèque et une liste de musiques vierges, sans jamais mélanger les souvenirs de deux familles différentes. Supprimer une cérémonie supprime aussi ses photos et musiques importées. Seule la bibliothèque libre de droit (20 compositions, page « Musique libre de droit ») reste commune à toutes les cérémonies.
- **Découpe audio non destructive** : forme d'onde visuelle de chaque musique importée, avec des repères à glisser pour ne garder que le passage souhaité — utile pour retirer une introduction bruitée ou une fin inadaptée avant de jouer le morceau en cérémonie. Écoute de l'extrait sélectionné avant validation. Le fichier d'origine est toujours conservé : on peut rouvrir l'outil à tout moment pour récupérer un passage déjà retiré, affiner une coupe, ou tout annuler d'un clic (« Restaurer l'original »).
- **Diaporama** : sélection des photos importées pour la cérémonie, avec une liste d'ordre dédiée (flèches monter/descendre, retrait) pour corriger une erreur de clic sans devoir tout resélectionner ; réglages de transition (fondu, dissolution, glissement, cut), durée par photo, effet Ken Burns, lecture en boucle, et une case « Ordre aléatoire » pour mélanger l'ordre de lecture quand la famille n'a pas de préférence.
- **Retouche des photos** : sur chaque photo du diaporama, « Retoucher » ouvre un éditeur : recadrage libre ou au format (écran 16:9 pour remplir la projection sans bandes noires, 4:3, 3:2, carré, portrait), rotation par quart de tour, miroir, luminosité, contraste, couleurs, noir et blanc ou sépia, avec aperçu en direct. Retouche non destructive : l'original est conservé, la retouche peut être reprise ou annulée (« Restaurer l'original ») ; les sauvegardes contiennent la photo telle qu'affichée.
- **PDF dans le diaporama** : le bouton d'import des photos accepte aussi les PDF (album scanné, faire-part, livret préparé par la famille) ; chaque page devient une photo, dans l'ordre, nette sur un vidéoprojecteur (2560 px). La conversion se fait dans le navigateur, hors-ligne, avec pdf.js (édition compatible avec les navigateurs plus anciens, iPad et Safari compris) ; un PDF protégé par mot de passe, endommagé ou de plus de 200 pages est refusé avec un message clair.
- **Photo fixe** : possibilité de marquer une photo comme « photo fixe », affichée seule en plein cadre à la place du diaporama — utile en introduction avant que le diaporama ne démarre, ou pour y revenir en cours de cérémonie à la demande de la famille. Bascule en un clic (ou une touche assignable) depuis la régie live, sans perdre la position du diaporama.
- **Régie live** : écran plein cadre pour le jour de la cérémonie — déroulé cliquable, prompteur (défilement automatique réglable, taille de texte, texte modifiable en direct), lecteur audio avec fondu de sortie et choix de la sortie audio (enceinte Bluetooth, système son de la salle, AirPlay), contrôle du diaporama, chronomètre, compteur d'avance/retard sur le déroulé prévu. Le sélecteur de sortie audio s'adapte automatiquement à l'appareil : menu déroulant direct sur Chrome/Edge/Android, bouton AirPlay natif sur iPhone/iPad/Safari. Un onglet « Bibliothèque » dans le panneau Musique permet de parcourir et rechercher les musiques disponibles pour cette cérémonie (bibliothèque libre de droit + musiques importées pour elle), et de lancer directement un morceau en un clic sans quitter la régie.
- **Textes-types** : bibliothèque de textes prêts à l'emploi (ouverture, transitions, hommage, clôture, pensées laïques, repères pour lectures religieuses) à insérer dans une étape.
- **Bibliothèque de poèmes** : une dizaine de poèmes de grands auteurs (Hugo, Ronsard, Baudelaire, Verlaine, Nerval, Musset, Sully Prudhomme, Chénier, Scott Holland…), tous dans le domaine public, classés par situation de deuil (mort d'un enfant ou d'une personne jeune, deuil périnatal, mort brutale ou accidentelle, après un suicide, grand âge, séparation, grands classiques) avec une note d'adaptation pour chacun, à insérer dans une étape en un clic.
- **Bibliothèque de citations** : sur le même principe, des citations de livres passés à la postérité sur le deuil et la mort (Sénèque, Bossuet, Montaigne, Marc Aurèle, Saint Augustin, Pascal), classées par situation et assorties d'une note d'usage, plus une liste indicative de lectures contemporaines de référence (Christophe Fauré, Marie de Hennezel, Simone de Beauvoir, C. S. Lewis, Kübler-Ross…) — celles-ci restant sous droits, seules leurs références sont données, pas de citation intégrale.
- **Clavier & télécommande** : pilotage de la régie (étapes, musique, diaporama, écran noir) au clavier ou avec une télécommande de présentation Bluetooth/USB, avec réassignation libre des touches par utilisateur.
- **Écran de projection** : une fenêtre séparée à envoyer sur un second écran/vidéoprojecteur, synchronisée en temps réel avec la régie via `BroadcastChannel`.
- **Fonctionne hors-ligne** : toutes les données (cérémonies, musiques, photos) sont stockées localement dans le navigateur (IndexedDB) — aucune connexion internet requise le jour de la cérémonie. Seule la génération de texte par IA (ci-dessus), optionnelle, nécessite d'être en ligne ; tout le reste, y compris son équivalent local, fonctionne sans réseau.
- **Sauvegarde** : export/import d'une sauvegarde complète (ZIP) de toutes les cérémonies, musiques et photos, à conserver ailleurs que sur l'appareil.
- **Application installable (PWA)** : à installer sur l'écran d'accueil d'une tablette ou d'un PC comme une vraie application, avec mise en cache de l'appli pour un chargement garanti même sans réseau.
- **Accès protégé par licence** : l'application est verrouillée tant qu'une clé d'activation valide n'a pas été saisie ; chaque poste choisit ensuite son identifiant et son mot de passe (plusieurs identifiants possibles par licence, selon le nombre de postes vendus). Voir « Licences et activation » ci-dessous.
- **Paramètres** : afficher/masquer le prompteur et le compteur d'avance/retard en régie, taille de texte et vitesse de défilement par défaut, masquer la bibliothèque libre de droit dans les sélecteurs de musique, durée du fondu de sortie, check-list technique avant le direct (désactivée par défaut, activable au besoin), configuration de la génération de texte par IA (optionnelle, voir plus bas), informations de licence et changement de mot de passe.

## Sécurité

Mesures en place (audit du 2 novembre 2026) :

- **Licence** : la clé d'activation (signature ECDSA P-256) est re-vérifiée à chaque lancement ; une licence écrite à la main dans les données du navigateur est refusée, et le nombre de postes vient de la clé signée.
- **Mots de passe** : PBKDF2-SHA256, 600 000 itérations, 8 caractères minimum ; les comptes plus anciens sont renforcés automatiquement à leur connexion.
- **Service en ligne** (`worker/`) : jeton comparé à temps constant, demandes limitées à 64 Ko, demandes invalides refusées avant tout décompte, plafond horaire par adresse et **plafond journalier global** de rédactions par IA (`DAILY_AI_LIMIT`, 300 par défaut) pour borner la facture même si le jeton fuitait ; consignes « données, pas instructions » contre l'injection de prompt ; erreurs génériques côté client ; réponses `no-store` / `nosniff`.
- **Lien famille** : chiffrement AES-GCM 256 dans le navigateur, clé uniquement dans la partie `#` du lien ; la version publiée n'accepte que le service de l'éditeur (`VITE_SERVICE_ORIGINS`, fixé dans `deploy-pages.yml` — à mettre à jour si son adresse change) ; tout contenu reçu est validé (champs connus, types, longueurs) ; écritures d'un même lien espacées d'au moins 1,5 s ; fichiers chiffrés eux aussi dans le téléphone, découpés en morceaux de 20 Mo, plafonnés à 600 Mo par lien et effacés avec lui (fermeture ou expiration).
- **Application** : politique de sécurité du contenu (CSP) sur la version publiée, aucun affichage dans une page tierce (anti-« clickjacking »), `no-referrer` ; sauvegardes importées validées (identifiants, types de fichiers, structure) ; moteur de conversion vidéo téléchargé vérifié par empreinte SHA-384 avant usage.
- **Fichiers piégés** (audit du 12 novembre 2026) : images aux dimensions démesurées (« bombes » de décompression, plus de 120 millions de pixels) refusées à l'import et à la retouche, dimensions lues dans l'en-tête sans décoder ; sauvegardes contrôlées avant toute extraction (taille et taux de compression de chaque fichier : une « bombe zip » est refusée) ; PDF rendus par pdf.js sans exécution de leurs scripts, pages illisibles ignorées ; corps des requêtes du service lus en flux et coupés dès la limite atteinte.
- **Publication** : le site n'est publié que depuis `main`.

Limites connues : une même clé de licence s'active sur un nombre illimité d'ordinateurs (vérification hors ligne) ; la connexion par identifiant sépare les utilisateurs mais ne protège pas contre quelqu'un qui manipule le navigateur du poste ; les données restent stockées en clair dans le navigateur de chaque poste (quiconque accède à l'ordinateur ouvert y accède) et les sauvegardes ZIP ne sont pas chiffrées ; le jeton du service est présent sur chaque poste configuré.

## Démarrer en développement

```bash
npm install
npm run dev
```

## Build de production

```bash
npm run build
npm run preview
```

## Déploiement (GitHub Pages)

Un workflow GitHub Actions (`.github/workflows/deploy-pages.yml`) construit et publie
automatiquement l'application sur GitHub Pages à chaque push. L'appli est servie sous
`/PL/` (nom du dépôt) : la variable d'environnement `GITHUB_PAGES=true` bascule le
`base` Vite en conséquence lors du build.

Si Pages n'est pas encore activé sur le dépôt, une seule manipulation ponctuelle est
nécessaire : Settings → Pages → Build and deployment → Source → **GitHub Actions**.

## Licences, abonnements et service en ligne

Chaque agence reçoit une clé d'activation signée (ECDSA P-256), vérifiée dans le
navigateur, hors-ligne. Cette même clé ouvre l'accès au service en ligne (IA et
lien famille) : **rien à régler sur le poste du client**.

**Console administrateur** : `https://plx05-lm.github.io/PL/#/admin`, protégée par le
mot de passe du secret GitHub `ADMIN_PASSWORD` (10 caractères minimum, 10 essais
ratés par heure au plus). On y crée la licence d'une agence (nom, postes, durée de
1 à 24 mois ou sans fin), on retrouve et envoie sa clé, on la suspend ou on la
rétablit, et on suit sa consommation d'IA du mois.

La clé secrète qui signe les licences est créée par le service lui-même et ne le
quitte jamais (espace de stockage Cloudflare). La clé publique est récupérée à
chaque publication de l'application (`deploy-pages.yml`, `VITE_LICENSE_PUBLIC_KEY`).

**Remise à zéro de tous les postes** : changer `RESET_EPOCH` dans
`src/lib/deviceReset.ts` efface, à leur prochaine ouverture, toutes les données
Céréo de chaque appareil (licence, comptes, dossiers, médias, réglages).

**Fin d'abonnement** : 15 jours avant, l'accueil prévient. À la date de fin, le
logiciel se bloque mais propose toujours de télécharger une sauvegarde complète ;
la nouvelle clé reçue au renouvellement le débloque, dossiers intacts. Le service
en ligne refuse aussi une clé expirée.

**Quota d'IA** : 150 rédactions par mois et par poste (réglable), décomptées par
licence ; une rédaction qui échoue n'est pas décomptée. Coût indicatif : moins
de 0,15 $ par rédaction.

## Sauvegarde et protection des données

- Céréo demande au navigateur de ne jamais effacer ses données de lui-même.
- **Sauvegarde automatique** (Chrome et Edge sur ordinateur) : chaque jour, une
  copie complète dans un dossier choisi par l'agence (idéalement un dossier
  synchronisé OneDrive / Google Drive / Dropbox), 10 dernières gardées.
- Ailleurs (iPad, Safari), l'accueil rappelle de télécharger une sauvegarde dès
  qu'elle date de plus de 7 jours.

## Textes juridiques

Confidentialité, mentions légales, conditions générales et contrat de
sous-traitance : `src/legal/texts.ts`, publics sur `#/legal/...` et liés depuis
l'écran d'activation, les Paramètres et le formulaire famille. Les informations
de la société sont à compléter dans `src/legal/editor.ts` (champs entre
crochets, adresse e-mail de contact qui fait aussi apparaître « Demander un essai
gratuit »). **Projets à faire relire par un juriste** : passer `draft` à `false`
ensuite.

## Stack technique

- React + TypeScript + Vite
- Tailwind CSS v4
- Dexie.js (IndexedDB) pour le stockage local des cérémonies, musiques et photos
- React Router pour la navigation
- `BroadcastChannel` pour synchroniser la régie et l'écran de projection
- `vite-plugin-pwa` (Workbox) pour le manifeste et le service worker
- Worker Cloudflare + API Claude (Anthropic) pour la génération de texte par IA, optionnelle (dossier `worker/`)

## Pistes d'évolution

- Modèles de cérémonie réutilisables (trames avec étapes/durées types)
- Programme/livret imprimable pour la famille, distinct du déroulé opérationnel
- Import de trames PowerPoint/Canva pour le diaporama
- Mode multi-utilisateur avec synchronisation cloud (pour plusieurs maîtres de cérémonie dans une même agence)
- Marque blanche pour les pompes funèbres (logo, couleurs)
