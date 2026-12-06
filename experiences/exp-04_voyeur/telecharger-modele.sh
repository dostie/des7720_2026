#!/bin/sh
# Télécharge le modèle de détection du visage et des iris (quelques Mo) pour travailler hors ligne.
# À lancer une fois depuis le dossier experiences/exp-04_voyeur:  sh telecharger-modele.sh
curl -L -o ../../libs/mediapipe/face_landmarker.task \
  https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
