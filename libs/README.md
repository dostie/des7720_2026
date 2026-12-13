# libs/

Bibliothèques copiées localement pour travailler hors ligne, sans CDN ni installation.

- `p5.min.js` et `p5.sound.min.js`: p5.js **1.11.13** (branche stable 1.x, la plus documentée).
- p5.js 2.x existe (changements: `setup` asynchrone, nouvelles API). Ne pas mélanger les deux dans une même expérience.

Pour changer de version: remplacer ces fichiers et noter le changement dans le journal.
- `mediapipe/`: MediaPipe Tasks Vision **1.3.0** (détection des mains et du visage), utilisé par `experiences/exp-02_viewfinder/`, `experiences/exp-03_harpe/` (mains) et `experiences/exp-04_voyeur/` (visage et iris). Les modèles `hand_landmarker.task` et `face_landmarker.task` (Google, licence Apache 2.0) sont versionnés dans ce dossier pour que les pages GitHub fonctionnent sans télécharger. Si l'un manque, `sh telecharger-modele.sh` (dans le projet concerné) le récupère.
