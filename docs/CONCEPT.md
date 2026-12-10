# Élan — document de fondation

Application d'entraînement à la maison, pour deux personnes (profils séparés),
installable sur téléphone (PWA), qui fonctionne hors ligne et garde toutes les
données sur l'appareil.

## 1. Le besoin

- Des séances complètes et guidées de **20, 25 ou 30 minutes**, ou d'une durée **libre**.
- Objectif principal : **perte de poids** ; objectif secondaire : **renforcement musculaire**.
- **Sans matériel** par défaut ; le matériel disponible se coche (haltères, kettlebell,
  élastique, chaise, corde à sauter, barre de traction).
- Des exercices choisis pour leur efficacité, avec une méthode fondée sur la recherche.
- Un **suivi** : historique, minutes hebdomadaires, poids et tour de taille, bilans de forme.

## 2. La méthode (ce que dit la recherche, et ce que l'appli en fait)

| Constat scientifique | Traduction dans l'appli |
|---|---|
| OMS 2020 : 150–300 min/sem d'activité modérée (ou 75–150 vigoureuse) **et** du renforcement ≥ 2 j/sem (Bull et al., *BJSM* 2020). | Objectif hebdo par défaut : 150 min, 3 à 4 séances. Jauge de la semaine sur l'accueil. |
| Pour perdre du poids, > 250 min/sem apportent une perte cliniquement significative ; 150–250 min, une perte modeste (Donnelly et al., ACSM, *MSSE* 2009). | Objectif réglable jusqu'à 300 min. Message honnête : l'alimentation reste le levier principal. |
| Le travail par intervalles réduit davantage la masse grasse que le continu modéré (−28,5 % de plus, Viana et al., *BJSM* 2019), à résultats proches pour ~40 % de temps en moins (Wewege et al., *Obes Rev* 2017). | Toutes les séances sont en intervalles (travail / récupération chronométrés). |
| Aérobie = meilleur levier sur la masse grasse ; ajouter la musculation améliore la composition corporelle (Willis et al., *J Appl Physiol* 2012). La musculation préserve la masse maigre en déficit calorique (Cava et al., *Adv Nutr* 2017). | Format recommandé « Complet » : alternance renfo / cardio (circuit métabolique). |
| Alterner haut et bas du corps garde le cœur haut tout en laissant chaque muscle récupérer (« peripheral heart action »). | Le générateur évite deux exercices de la même zone à la suite. |
| Échauffement RAMP : élever, activer, mobiliser, potentialiser (Jeffreys, 2007). | Échauffement de 3 à 4 min construit dans cet ordre, retour au calme de 2 à 3 min. |
| L'effort perçu (RPE, échelle CR10 de Borg) × durée = charge de séance (Foster et al., *JSCR* 2001), outil validé pour piloter l'entraînement. | Après chaque séance : note d'effort. L'appli ajuste le niveau (autorégulation). |
| Dépense : kcal/min = MET × 3,5 × poids(kg) / 200 (Compendium, Ainsworth 2011 ; Herrmann 2024). | Calories estimées par exercice selon son MET. Affiché comme estimation. |
| Récupération : 48 h entre deux séances intenses sur les mêmes muscles. | La suggestion du jour alterne formats et intensités selon l'historique. |
| Protéines ~1,6 g/kg/j optimisent les gains musculaires (Morton et al., *BJSM* 2018). | Conseil dans la page « La méthode ». |

### Paramètres d'intervalle par niveau (indice de progression 1,0 → 3,75)

| Indice | Travail | Récup | Repos entre tours |
|---|---|---|---|
| 1,0 | 30 s | 30 s | 75 s |
| 1,5 | 35 s | 25 s | 70 s |
| 2,0 | 40 s | 20 s | 60 s |
| 2,5 | 45 s | 20 s | 60 s |
| 3,0 | 45 s | 15 s | 50 s |
| 3,5 | 50 s | 15 s | 45 s |

**Autorégulation** après chaque séance :
- RPE ≤ 5 et séance terminée → indice + 0,25 (« un cran plus dur la prochaine fois ») ;
- RPE 6 à 8 → on garde : c'est la zone efficace ;
- RPE ≥ 9, ou séance écourtée avec un RPE ≥ 7 → indice − 0,25.
- Séance écourtée avec un RPE < 7 → indice inchangé (l'arrêt peut venir d'autre chose que la difficulté).

### Formats de séance

| Format | Contenu | Pour quoi |
|---|---|---|
| Complet (recommandé) | alternance renfo poly-articulaire / cardio | perte de poids + muscle |
| Brûle-graisses | intervalles cardio intenses, quelques mouvements de force explosifs | dépense maximale |
| Renfo | circuits de mouvements fondamentaux : squat, charnière, poussée, tirage, fente, gainage | muscle, métabolisme |
| Bas du corps / Haut du corps / Abdos-gainage | ciblé, avec quelques blocs cardio | variété |
| Mobilité | enchaînement doux d'étirements et de mobilité | jours de repos actif |

Option **« sans saut »** : remplace tous les exercices à impact (appartement, articulations).

## 3. Design

- **Nom** : Élan.
- **Idée directrice** : chaque phase a sa couleur, partout dans l'appli.
  Échauffement = ambre, effort = rouge pouls, récupération = bleu oxygène,
  retour au calme = vert. La séance se lit comme un **ruban** de couleurs
  proportionnel au temps (aperçu, lecteur, historique). Pendant la séance,
  tout l'écran prend la couleur de la phase : lisible à deux mètres.
- **Couleurs** : craie `#EEF1F4` (fond), encre `#1B1E33`, pouls `#E8335F`,
  oxygène `#1E96C8`, ambre `#F2A81D`, calme `#2FAF83`. Thème sombre automatique.
- **Typo** : *Big Shoulders Display* (chiffres et titres, esprit tableau d'affichage
  de stade) ; *Atkinson Hyperlegible* (texte, conçue pour la lisibilité — utile
  quand on lit l'écran en plein effort).
- **Figures animées** : chaque exercice est montré par un personnage animé
  (squelette paramétrique en SVG, poses interpolées), sans image externe.

## 4. Architecture technique

- **PWA sans framework ni étape de build** : HTML + CSS + modules JavaScript.
  Rien à installer, hébergeable sur n'importe quel hébergeur statique HTTPS.
- **Hors ligne** : service worker qui met en cache toute l'appli.
- **Données** : `localStorage`, par profil ; export / import JSON pour sauvegarder.
- **Lecteur** : minuterie basée sur l'horloge réelle (pas de dérive), bips Web Audio,
  annonces vocales en français, vibrations, écran maintenu allumé (Wake Lock),
  reprise d'une séance interrompue.

```
index.html            coquille de l'appli
manifest.webmanifest  installation
sw.js                 cache hors ligne
css/app.css           design system + écrans
js/main.js            démarrage, routeur
js/state/store.js     profils, séances, mesures, réglages
js/data/exercises.js  base d'exercices (MET, muscles, matériel, consignes)
js/data/method.js     contenu « La méthode » + références
js/engine/            générateur de séance, calories, progression, stats
js/player/            moteur de minuterie, sons et voix
js/figures/           personnage animé et poses
js/ui/                petits utilitaires DOM, icônes, graphiques
js/views/             écrans
tests/                tests du moteur (node --test)
```

## 5. Écrans

1. **Bienvenue** : création de profil (prénom, poids, taille, âge, niveau, matériel).
2. **Accueil** : semaine en cours, suggestion du jour, départ rapide 20 / 25 / 30 / Libre.
3. **Composer** : durée, format, niveau, matériel, option sans saut.
4. **Aperçu** : ruban, blocs, exercices (remplaçables un par un), démarrer.
5. **Lecteur** : plein écran, couleur de phase, figure animée, compte à rebours.
6. **Bilan de séance** : durée, kcal, note d'effort, ressenti.
7. **Progrès** : minutes par semaine, calendrier, poids / tour de taille, bilans de forme, historique.
8. **Exercices** : bibliothèque filtrable, fiche détaillée animée.
9. **Profil** : réglages, objectifs, profils, sauvegarde, « La méthode ».

> Avertissement : l'appli ne remplace pas un avis médical. En cas de pathologie,
> de grossesse ou de douleur, demander l'avis d'un médecin.
