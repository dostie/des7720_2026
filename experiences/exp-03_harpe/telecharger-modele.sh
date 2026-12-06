#!/bin/sh
# Télécharge le modèle de détection de main (environ 7,5 Mo) pour travailler hors ligne.
# À lancer une fois depuis le dossier experiences/exp-03_harpe:  sh telecharger-modele.sh
curl -L -o ../../libs/mediapipe/hand_landmarker.task \
  https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
