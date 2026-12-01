// Police: Playwrite AU SA Guides (chargee par le <link> Google Fonts dans index.html)

let number = 0;
let lastUpdate = 0;   // moment du dernier +1

function setup() {
    createCanvas(640, 640);
}

function draw() {
    background(17);
    fill(255);
    textSize(32);
    textAlign(CENTER, CENTER);
    textFont("Playwrite AU SA Guides");

    // 1. Le délai: on ne fait rien avant 5 secondes
    if (millis() > 5000) {

        // 2. L'intervalle: 1 seconde depuis le dernier +1 ?
        if (millis() - lastUpdate > 1000) {
            number = number + 1;
            lastUpdate = millis();
        }

        text(number, width / 2, height / 2);
    }
}

function mousePressed() {
}
