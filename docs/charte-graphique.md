# Charte graphique Céréo — « Nuit et or patiné »

Céréo accompagne des moments de deuil : l'interface doit inspirer **confiance, sobriété et
dignité**, comme un beau faire-part. Peu d'éléments, beaucoup d'air, un or réservé à
l'essentiel. Les jetons sont définis une seule fois dans `src/index.css` (`@theme`).

## Couleurs

| Rôle | Jeton | Valeur | Usage |
|---|---|---|---|
| Fond | `ink` | `#0D0E11` | Fond général, nuit neutre et chaude |
| Surface | `panel` | `#15171B` | Cartes, barre latérale |
| Surface relevée | `panel-2` | `#1C1F25` | Champs, survols |
| Filet | `line` | `#2A2D34` | Bordures |
| Filet appuyé | `line-strong` | `#3B3F48` | Bordures au survol |
| Texte | `fg` | `#EEEBE5` | Ivoire chaud, texte principal |
| Texte secondaire | `muted` | `#A3A6AE` | Aides, légendes (contraste ≥ 7:1 sur `panel`) |
| Or patiné | `gold` | `#C9A55E` | Action principale, état actif — **avec parcimonie** |
| Or sourd | `gold-dim` | `#A8884C` | Contours, survol des actions or |
| Voile or | `gold-soft` | or à 12 % | Fond de l'élément actif |
| Sauge | `sage` | `#93AA8F` | Réussite, « en ligne », confirmé |
| Acier | `steel` | `#8FA9C4` | Photo fixe, information |
| Alerte | `danger` | `#D46A5F` | Erreurs, suppression |

Règles : **une seule action or par écran** ; le texte n'est jamais gris sur gris en dessous
de 4,5:1 ; l'écran projeté (régie, projection) reste noir pur, rien ne doit distraire
l'assemblée.

## Typographie

- **Titres : Cormorant Garamond** (600), serif classique au dessin noble, chiffres
  alignés. Titre de page `text-5xl`/`text-4xl`, titre de carte `text-3xl`.
- **Texte : Inter** (variable), très lisible à petite taille et sur écran.
- **Étiquettes de section** : petites capitales Inter, `uppercase tracking-[0.14em]`,
  couleur `muted`.
- Les petits textes gagnent un demi-point (`text-xs` 12,5 px, `text-sm` 14 px).
- Les deux polices sont embarquées : Céréo garde son apparence hors connexion.

## Marque

Flamme dans un médaillon cerclé d'or, nom « Céréo » en Cormorant, sous-titre
« CÉRÉMONIES FUNÉRAIRES » en petites capitales espacées. Composant `Wordmark`
(`src/components/AppShell.tsx`).

## Formes

- Arrondis : `md` 8 px (boutons, champs), `lg` 12 px, `xl` 16 px (cartes), `2xl` 20 px
  (fenêtres).
- Ombres rares et profondes, seulement pour ce qui flotte (fenêtres, cartes au survol).
- Filet or dégradé (`rule-gold`) pour séparer la marque du contenu.
- Cibles tactiles d'au moins 44 px sur téléphone et tablette.

## Mouvement

Toujours court (160 à 320 ms), doux (`ease-out-soft`) et utile :
- entrée de page en fondu léger ;
- apparition des fenêtres en fondu avec un léger glissement ;
- cartes du tableau de bord qui se soulèvent de 2 px au survol, flèche qui avance ;
- appui de bouton : 1 px.

Tout mouvement est coupé quand l'appareil demande moins d'animations
(`prefers-reduced-motion`).

## Ton

Phrases courtes, vouvoiement, vocabulaire du métier (« rencontre », « déroulé »,
« régie »), jamais de jargon technique. Pas d'emoji dans l'interface.
