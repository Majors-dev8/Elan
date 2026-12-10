# Élan

Application de sport à installer sur le téléphone, pour deux profils. Séances guidées de 20, 25, 30 minutes ou de durée libre, pensées d'abord pour la perte de poids, avec une part de renforcement. Un coach 3D montre chaque mouvement, une voix guide la séance et une musique générée suit l'intensité.

Le pourquoi des choix (méthode, études, structure des séances) est détaillé dans [docs/CONCEPT.md](docs/CONCEPT.md) et dans l'écran « La méthode et les études » de l'appli.

## Ce que fait l'appli

- **Séance du jour** proposée selon l'historique (alternance cardio et renfo, récupération après une séance difficile).
- **Composer** : durée, format (Complet, Brûle-graisses, Renfo, Bas du corps, Haut du corps, Abdos, Mobilité), intensité, matériel disponible, option sans saut.
- **Aperçu** : échauffement, circuits, retour au calme. Chaque exercice peut être remplacé, ou la séance entière regénérée.
- **Lecteur** plein écran, avec une couleur par phase, le coach 3D (rotation au doigt), la voix, les bips, la musique et l'exercice suivant pendant la récupération. La séance peut être reprise après une interruption.
- **Bilan** : effort ressenti de 1 à 10. Cette note ajuste automatiquement la difficulté des séances suivantes.
- **Progrès** : minutes par semaine par rapport à l'objectif OMS, calendrier de régularité, poids et tour de taille, bilan de forme (pompes, squats, gainage).
- **104 exercices** avec consignes, erreurs fréquentes, variantes plus faciles et plus difficiles.
- Fonctionne **hors ligne** une fois installée. Les données restent sur le téléphone (export et import possibles depuis le profil).

## Installer sur le téléphone

L'appli doit être servie en HTTPS (GitHub Pages, Netlify, Cloudflare Pages… : ce sont des fichiers statiques, sans étape de build).

- **iPhone (Safari)** : ouvrir l'adresse, bouton Partager, puis « Sur l'écran d'accueil ».
- **Android (Chrome)** : ouvrir l'adresse, menu ⋮, puis « Installer l'application ».

Chacun installe l'appli sur son propre téléphone et crée son profil. Plusieurs profils peuvent aussi coexister sur un même téléphone.

## Développement

```bash
npm run serve      # http://localhost:8765
npm test           # tests du moteur (générateur, calories, progression, lecteur)
npm run sw         # à lancer avant chaque mise en ligne : met à jour la liste et la version du cache hors ligne
```

En local, le service worker est désactivé, sauf avec `?sw` dans l'adresse, pour que les modifications apparaissent sans vider le cache.

Outils de développement :

- `tools/gallery.html` : toutes les poses du coach, pour régler les animations (`?ids=squat,burpees`, `&mid` pour les images intermédiaires, `&view=side` pour forcer la caméra).
- `node tools/check-poses.js [ids]` : contrôle automatique des poses (genoux en hyperextension, membres sous le sol, dans le buste ou l'un dans l'autre).
- `node tools/probe.js '<pose json>'` : positions des articulations d'une pose.
- `tools/icon.html` : rendu des icônes.

## Structure

```
index.html, manifest.webmanifest, sw.js
css/app.css             design system (couleurs de phase, typographie, écrans)
js/main.js              routeur et barre d'onglets
js/coach/               squelette paramétrique (pose.js) et rendu three.js (coach3d.js)
js/data/exercises.js    base d'exercices et animations
js/engine/              générateur de séances, calories (METs), progression, statistiques
js/player/              moteur du lecteur (runner.js), sons, voix et musique (audio.js)
js/state/               stockage local par profil
js/views/               écrans
vendor/three.module.min.js, fonts/   dépendances embarquées (licences à côté)
```

Aucune dépendance à installer et aucun framework : HTML, CSS et modules JavaScript natifs.

## Avertissement

Élan ne remplace pas un avis médical. En cas de problème de santé, de douleur ou de reprise après une longue pause, demander l'avis d'un médecin.
