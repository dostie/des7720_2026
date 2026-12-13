// EXERCICE — CHANGEMENTS D'ÉTATS

// 5. Créer une variable state qui mémorise l'état actuel.
// On commence l'histoire avec l'état "debut".
// Les guillemets indiquent qu'il s'agit d'une chaîne de caractères (string).

let state = "debut";


function setup() {
  // 1. Créer le canevas et définir les propriétés du texte.

  createCanvas(640, 640);
  textAlign(CENTER, CENTER);
  textSize(30);
}


function draw() {

  // 3. Appeler la fonction debut() pour afficher notre première scène.
  // Tester le résultat dans le navigateur.

  // debut();

  // 4. Créer les deux autres fonctions milieu() et fin() plus bas.
  // Remplacer temporairement debut() par milieu(), puis par fin()
  // pour tester chaque scène individuellement.

  // 6. Remplacer l'appel direct de nos fonctions par des conditions.
  // Si state est égal à "debut", exécuter la fonction debut(), etc.
  // Tester en modifiant manuellement la valeur de state à l'étape 5.

  if (state === "debut") {
    debut();
  } else if (state === "milieu") {
    milieu();
  } else if (state === "fin") {
    fin();
  }
}


// 2. Créer notre première fonction personnalisée.
// Une fonction permet de regrouper une série d'instructions.
// Pour le moment, rien ne s'affiche puisque la fonction
// n'est pas encore appelée.

function debut() {
  background(255);
  fill(0);
  text("On frappe à la porte.", width/2, height/2);
}


// 4. Créer deux nouvelles fonctions en reprenant la même structure.
// Modifier la couleur du fond et le texte pour chaque scène.

function milieu() {
  background(255, 0, 0);
  fill(0);
  text("Vous ouvrez la porte.", width/2, height/2);
}

function fin() {
  background(0, 0, 255);
  fill(255);
  text("C'est vous, de l'autre côté.", width/2, height/2);
}


// 7. Ajouter une interaction pour changer d'état.
// mousePressed() est une fonction intégrée à p5.js
// qui s'exécute une fois à chaque clic de souris.

function mousePressed() {

  // 8. Si nous sommes au début de l'histoire,
  // changer la valeur de state pour passer au milieu.
  // Tester cette première transition.

  if (state === "debut") {
    state = "milieu";
  }

  // 9. Ajouter les autres transitions avec else if.
  // Une fois à la fin, revenir au début de l'histoire.

  else if (state === "milieu") {
    state = "fin";
  } else if (state === "fin") {
    state = "debut";
  }
}


// 10. EXPÉRIMENTATION
// Ajouter une quatrième scène.
// Ajouter des formes ou des animations dans chaque scène.
// Modifier les conditions de transition entre les scènes.
// Est-ce que toutes les scènes doivent nécessairement
// être accessibles dans le même ordre ?