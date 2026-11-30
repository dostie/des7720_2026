// exp-01, friction
// Intention: ...
// Mécanisme (délai, condition, seuil, réaction): ...


// ---------------------Variables Globales-------------------
let etat = { dernierClic: 0 };

// ---------------------PRELOAD---------------------

// ---------------------SETUP---------------------
function setup() {
  createCanvas(windowWidth, windowHeight);
}

function draw() {
  background(17);
  noStroke();
  fill(255);
  circle(mouseX, mouseY, 40);
}

function mousePressed() {
  etat.dernierClic = millis();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
