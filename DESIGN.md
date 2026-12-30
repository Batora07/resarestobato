---
name: Chez Lina
description: Identité publique du bistrot et interface du personnel de RésaResto
colors:
  primary: "#124be0"
  paper: "#faf9f5"
  ink: "#141412"
  background: white
  foreground: "#121725"
typography:
  display:
    fontFamily: DM Sans, sans-serif
    fontSize: 21.3vw
    fontWeight: 750
    lineHeight: 1
    letterSpacing: "-0.078em"
  headline:
    fontFamily: DM Sans, sans-serif
    fontSize: min(10vw, 11rem)
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.065em"
  title:
    fontFamily: DM Sans, sans-serif
    fontSize: clamp(1.75rem, 2.7vw, 3.5rem)
    fontWeight: 650
    letterSpacing: "-0.045em"
  body:
    fontFamily: DM Sans, sans-serif
    fontSize: 1.125rem
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: DM Sans, sans-serif
    fontSize: 1rem
    fontWeight: 650
    lineHeight: 1.3
rounded:
  book: 100px
  lg: 0.5rem
spacing:
  gutter: 4.5vw
  columns: 8vw
  plates: 1.2vw
components:
  book:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
    rounded: "{rounded.book}"
    padding: 0.93rem 1.35rem
    typography: "{typography.label}"
  login:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
    rounded: "{rounded.lg}"
    padding: 0.75rem
  input:
    rounded: "{rounded.lg}"
    padding: 0.75rem
---

# Design System: Chez Lina

## Overview

**Creative North Star: "L’affiche de bistrot"**

Le nom de Chez Lina tient sur une ligne et occupe presque toute la largeur de la page. Sous les lettres bleues, une photo de la salle prend le relais, bord à bord. Le fond crème reste visible autour des textes comme le papier d’une affiche.

La carte reprend ce rythme à une échelle plus petite. Les intitulés et les prix se lisent sur des lignes ouvertes, puis les photos des plats occupent toute la largeur. Dans l’espace du personnel, le bleu relie les actions à cette identité.

**Key Characteristics:**

- Bleu franc sur papier crème
- Grands titres serrés et marges généreuses
- Photographies rectangulaires sans texte superposé

## Colors

Le bleu franc est le seul accent. Les neutres changent selon le public.

- **Bleu franc** (primary) — cloche du bistrot, enseigne, titres de section, liens pratiques, sélection de texte et actions principales.
- **Papier crème et encre** (paper, ink) — fond et texte courant des pages publiques sous .lina.
- **Blanc et bleu nuit** (background, foreground) — fond et texte de l’espace personnel. Le blanc sert aussi aux libellés sur bleu.

Les variables partagées viennent de `app/globals.css`. Dans `app/home.css`, --blue reprend --primary.

## Typography

La police variable DM Sans est chargée localement sur les pages publiques. Les grandes lettres se resserrent à mesure que leur taille augmente.

| Rôle     | Usage                                                      |
| -------- | ---------------------------------------------------------- |
| display  | Enseigne centrée sur l’accueil uniquement                  |
| headline | Titres de section et titre de réservation alignés à gauche |
| title    | Familles de plats et sous-titres pratiques                 |
| body     | Texte courant, réduit à 1rem sur mobile                    |
| label    | Libellé de réservation accompagné d’une flèche diagonale   |

Le premier paragraphe de présentation sert de transition entre l’enseigne et la carte (clamp(1.7rem, 3.5vw, 4.6rem), interligne 1.08). Les prix utilisent des chiffres tabulaires.

Le personnel lit une sans-serif système. Les titres gras mesurent 2.25rem à la connexion et 1.875rem dans le tableau de bord.

## Layout

Sur l’accueil, les textes suivent les marges latérales gutter. La présentation répartit deux tiers de la grille au texte principal et un tiers au complément. La carte et les informations pratiques passent à deux colonnes égales. Les photos débordent de cette grille jusqu’aux bords de la fenêtre.

- **Au-delà de 720 px**, l’en-tête reste en haut au défilement. La salle est cadrée à 50 % horizontalement et 69 % verticalement. Les trois photos de plats ont la même largeur.
- **Jusqu’à 720 px inclus**, l’en-tête défile avec la page. La photo de salle est centrée (57svh, minimum 330px). Les textes passent sur une colonne et les titres de section à 13vw. La première photo de plat occupe les deux colonnes au-dessus des deux autres.
- **Réservation**, la page actuelle propose l’appel téléphonique. Le titre peut revenir à la ligne dans une page avec 5vw de marge intérieure.
- **Personnel**, la connexion est centrée verticalement et limitée à 28rem. La vue Service est centrée sur 72rem maximum. Sous la date, deux liens soulignés affichent les totaux de couverts et ciblent les titres Midi et Soir. Chaque titre occupe un bandeau gris clair et chaque jauge prend toute la largeur sous l’heure. Dès 768 px, Midi à gauche et Soir à droite occupent deux colonnes égales, séparées de 2rem puis de 3rem dès 1024 px. En dessous de 768 px, Midi précède Soir sur une seule colonne. La page Créneaux conserve sa largeur maximale de 48rem.

## Elevation & Depth

Les surfaces sont planes, sans ombre. L’en-tête et la barre mobile héritent du fond opaque de la page (z-index 3). Les ancres de section laissent 7rem au-dessus du contenu.

Quand le navigateur prend en charge les animations liées au défilement et que le mouvement est autorisé, la présentation, les titres de section, le portrait, les plats et les informations remontent de 18px. L’opacité passe de 0.35 à 1 sur les premiers 75 % de leur entrée dans la fenêtre.

## Shapes

Les images sont recadrées à bords droits avec object-fit: cover. La silhouette en capsule distingue l’action publique. Les champs et le bouton de connexion partagent un arrondi plus discret.

## Components

- **Navigation** — une cloche bleue ouvre l’en-tête. Sur mobile, le texte de marque et la réservation quittent l’en-tête. La barre fixe tient compte de la zone sûre du téléphone et la page réserve 105px plus cette zone en bas.
- **Réservation** — la capsule bleue épouse son libellé blanc. Au survol, le fond se mélange à 17 % de noir en 180ms. Le contour de focus bleu mesure 3px avec un décalage de 5px.
- **Personnes** — sur `/reserver`, huit boutons rectangulaires à angles droits forment deux rangées de quatre, même sur téléphone. Les chiffres gras sont centrés sur fond gris clair (#ebebeb). Le choix actif (2 par défaut) apparaît en blanc sur le bleu du site. Hauteur minimale de 3.25rem, espacement de 0.5rem et contour bleu de 3px au focus clavier. Le lien téléphonique pour les groupes de plus de huit reste sous la grille.
- **Liens** — au survol, le texte devient bleu et souligné. Les liens pratiques sont déjà soulignés au repos. Le focus public reprend la couleur courante.
- **Carte** — chaque ligne sépare le plat à gauche et le prix à droite. Un espace de 2.5rem sépare les familles de plats.
- **Connexion** — chaque libellé précède son champ bordé. Le bouton bleu passe à 60 % d’opacité pendant l’envoi et affiche « Connexion en cours… ». Une erreur apparaît avant le bouton avec le rôle alert.

## Do's and Don'ts

### Do:

- Do conserver « Chez Lina » sur une ligne et vérifier à 360 px que la page reste dans la largeur de l’écran.
- Garder « Appeler pour réserver » en bas de l’accueil mobile, puis séparer « Appeler » et « Réserver une table » à la livraison du formulaire.
- Do signaler les photos d’illustration et conserver les libellés visibles des champs.

### Don't:

- Don’t ajouter de cadre rétro, de dégradé ou d’effet de verre aux photos.
- Don’t étendre la typographie géante de l’enseigne aux écrans de gestion.
