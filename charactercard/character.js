const character = {
    name: "Snortleblat",
    class: "Swamp Beast Diplomat",
    level: 5,
    health: 100,
    image: "character_img.webp",

    attacked() {
        this.health -= 20;
        if (this.health <= 0) {
            this.health = 0;
            renderCharacter();
            alert(`${this.name} has died!`);
            return;
        }
        renderCharacter();
    },

    levelUp() {
        this.level += 1;
        renderCharacter();
    }
};

function renderCharacter() {
    document.getElementById("character-img").src = character.image;
    document.getElementById("character-img").alt = `${character.name} the ${character.class}`;
    document.getElementById("character-name").textContent = character.name;
    document.getElementById("character-class").textContent = `Class: ${character.class}`;
    document.getElementById("level").textContent = character.level;
    document.getElementById("health").textContent = character.health;
}

const attackedButton = document.getElementById("Attacked");
const levelUpButton = document.getElementById("level-up");

attackedButton.addEventListener("click", () => {
    character.attacked();
});

levelUpButton.addEventListener("click", () => {
    character.levelUp();
});

renderCharacter();