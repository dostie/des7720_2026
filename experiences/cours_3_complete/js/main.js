// FONTS GOOGLE FONTS -
// 1. Choisir une police d'écriture sur le le site + clique sur Get font + Get embed code
// 2. Copy code du HTML (seulement le dernier lien (3e <link> dans la boite de code) est nécessaire. Collé dans dans le fichier html dans <head> </head>
// 3. Pas besoin de preload finalement, car la police est téléchargé via le fichier HTML. Simplement noter le nom exact de la police d'écriture dans le lien HTML (family=nom+de+la+police)
// 4. avec la fonction integré p5js text(), inscrire comme premier argument le texte à afficher entre guillemets. Les deux paramètres suivants sont la position du text dans le canevas.
// 5. Pour utiliser la police d'écriture choisis, utiliser textFont("nom+de+la+police"), en remplacant les + par des espaces. Le nom doit être exact (majuscule, chiffre.. etc). Utiliser cette fonction AVANT d'afficher le texte avec text().
// 6. Utiliser les fonctions textSize(), textAlign(), fill() ... pour modifier la typographie
// 7. Voir https://p5js.org/reference/#Typography pour plus de fonctions intégrés!


let font;
let points;

function setup() {
  createCanvas(640, 640);
}

function draw() {
  background(255, 0, 0);

  textFont("Jacquarda Bastarda 9");
  textSize(100);
  textAlign(CENTER, CENTER);
  fill(0);

  text("Hello World", width / 2, height / 2);
}



// textToPoints()
// 8. Télécharger la police depuis Google Fonts et placer le fichier .ttf dans assets/fonts.
// 9. Charger la police avec await loadFont() dans async function setup(). Utiliser la fonction textToPoints pour créer des points autour de la police.
// 10. les points sont maintenant chargés dans points. Il on peut maintenant utiliser ces points. Pour savoir comment utiliser une donnée, on console.log
// 11. Intro For loop. For (let p of points){quoi faire}. Donc création d'une variable p pour chaque point.
// 12. On dessine les points ici. ellipse(p.x, p.y, 3).
// 13. Ajout interactif : calculer la distance souris et point dist(mouseX, mouseY, p.x, p.y)
// 14. map cette distance à la taille de l'ellipse ellipseSize = map(d, 0, 100, 100, 3, true)



// VERSION TEXT TO POINTS
// let ellipseSize;
// async function setup() {
//   createCanvas(640, 640);

//   // En p5.js 2, await attend que la police soit chargée avant de continuer.
//   font = await loadFont("./assets/fonts/JacquardaBastarda9-Regular.ttf");
  
//   textSize(100);
//   textAlign(CENTER, CENTER);
//   points = font.textToPoints("hello world", width / 2, height / 2, {
//     sampleFactor: 0.2
//   });

// }

// function draw() {
//   background(255, 0, 0);
//   noStroke();
//     for (let p of points) {
//       let d = dist(mouseX, mouseY, p.x, p.y);
//       ellipseSize = map(d, 0, 100, 100, 3, true);
// ellipse(p.x, p.y, ellipseSize);
//       fill(0,0,255)
//       ellipse(p.x, p.y, 3);
//     }
// }