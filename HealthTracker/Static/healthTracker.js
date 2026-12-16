const form = document.getElementById("log-health-form");
const logsBody = document.getElementById("recent-logs-body");
const categorySelect = document.getElementById("category");
const amountLabel = document.getElementById("amount-label");
const amountInput = document.getElementById("calories");
const profileMenuBtn = document.getElementById("profile-menu-btn");
const profileDropdown = document.getElementById("profile-dropdown");

if (profileMenuBtn && profileDropdown) {
    profileMenuBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        const isOpen = !profileDropdown.hidden;
        profileDropdown.hidden = isOpen;
        profileMenuBtn.setAttribute("aria-expanded", String(!isOpen));
    });

    document.addEventListener("click", (event) => {
        if (!event.target.closest(".profile-menu")) {
            profileDropdown.hidden = true;
            profileMenuBtn.setAttribute("aria-expanded", "false");
        }
    });
}

const CATEGORY_UNITS = {
    food: { label: "Calories", placeholder: "e.g. 500" },
    water: { label: "Ounces", placeholder: "e.g. 32" },
    exercise: { label: "Minutes", placeholder: "e.g. 60" },
    sleep: { label: "Hours", placeholder: "e.g. 8" },
};

const STAGE_IMAGE_FILES = {
    "Acorn": "Acorn.png",
    "Sprout": "Sprout.png",
    "Seedling": "Seedling.png",
    "Sapling": "Sapling.png",
    "Young Tree": "YoungTree.png",
    "Juvenile Oak": "JuvenileOak.png",
    "Developing Tree": "DevelopingTree.png",
    "Establishing Oak": "EstablishingOak.png",
    "Grown Oak": "GrownOak.png",
};

function updateAmountUnit() {
    if (!categorySelect || !amountLabel) return;

    const selected = categorySelect.value.toLowerCase();
    const config = CATEGORY_UNITS[selected] || CATEGORY_UNITS.food;

    amountLabel.textContent = config.label;
    if (amountInput) {
        amountInput.placeholder = config.placeholder;
    }
}

if (categorySelect) {
    categorySelect.addEventListener("change", updateAmountUnit);
    updateAmountUnit(); // Sync on initial page load / form reset
}

function updateTrackerUI(character) {
    if (!character) return;

    if (character.totals) {
        const foodEl = document.getElementById("total-food");
        const waterEl = document.getElementById("total-water");
        const exerciseEl = document.getElementById("total-exercise");
        const sleepEl = document.getElementById("total-sleep");
        const imgEl = document.getElementById("char-image");
        const navImgEl = document.getElementById("nav-char-image");

        if (navImgEl && character.stage) {
            const fileName = STAGE_IMAGE_FILES[character.stage] || "Acorn.png";
            navImgEl.src = `/static/images/icon-images/${fileName}`;
            navImgEl.alt = `${character.stage} avatar`;
        }

        if (imgEl && character.stage) {
            const fileName = STAGE_IMAGE_FILES[character.stage] || "Acorn.png";
            imgEl.src = `/static/images/icon-images/${fileName}`;
            imgEl.alt = `${character.stage} character`;
        }

        if (foodEl) foodEl.textContent = character.totals.food ?? 0;
        if (waterEl) waterEl.textContent = character.totals.water ?? 0;
        if (exerciseEl) exerciseEl.textContent = character.totals.exercise ?? 0;
        if (sleepEl) sleepEl.textContent = character.totals.sleep ?? 0;
    }

    const stageEl = document.getElementById("char-stage");
    const levelEl = document.getElementById("char-level");
    const moodEl = document.getElementById("char-mood");
    const pointsEl = document.getElementById("char-points");
    const levelProgressEl = document.getElementById("char-level-progress");
    const nextLevelEl = document.getElementById("char-next-level");
    const pointsNeededEl = document.getElementById("char-points-needed");
    const nextStageEl = document.getElementById("char-next-stage");
    const nextStageLevelEl = document.getElementById("char-next-stage-level");

    if (stageEl) stageEl.textContent = character.stage;
    if (levelEl) levelEl.textContent = character.level;
    if (moodEl) moodEl.textContent = character.mood;
    if (pointsEl) pointsEl.textContent = character.points ?? 0;
    if (levelProgressEl) levelProgressEl.textContent = character.points_into_level ?? 0;
    if (nextLevelEl && character.level != null) nextLevelEl.textContent = character.level + 1;
    if (pointsNeededEl) pointsNeededEl.textContent = character.points_to_next_level ?? 50;
    if (nextStageEl && character.next_stage) nextStageEl.textContent = character.next_stage;
    if (nextStageLevelEl && character.next_stage_level != null) {
        nextStageLevelEl.textContent = character.next_stage_level;
    }
}

function renderRecentLogs(logs) {
    if (!logsBody) return;

    logsBody.innerHTML = "";

    if (!Array.isArray(logs) || logs.length === 0) {
        const emptyRow = document.createElement("tr");
        emptyRow.className = "empty-row";

        const emptyCell = document.createElement("td");
        emptyCell.colSpan = 5;
        emptyCell.textContent = "No entries logged yet.";

        emptyRow.appendChild(emptyCell);
        logsBody.appendChild(emptyRow);
        return;
    }

    for (const log of logs) {
        const row = document.createElement("tr");
        row.dataset.entryId = log.id;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = log.category;

        const caloriesCell = document.createElement("td");
        caloriesCell.textContent = log.calories;

        const notesCell = document.createElement("td");
        notesCell.textContent = log.notes ?? "";

        const loggedAtCell = document.createElement("td");
        loggedAtCell.textContent = log.logged_at;

        const actionCell = document.createElement("td");
        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "delete-log-btn";
        deleteBtn.dataset.entryId = log.id;
        deleteBtn.textContent = "Delete";
        actionCell.appendChild(deleteBtn);

        row.append(categoryCell, caloriesCell, notesCell, loggedAtCell, actionCell);
        logsBody.appendChild(row);
    }
}

if (form) {
    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const formData = new FormData(form);
        const response = await fetch(form.action, {
            method: "POST",
            body: formData,
            headers: {
                "X-Requested-With": "XMLHttpRequest",
            },
        });

        const data = await response.json();
        console.log("Server response:", data);

        if (data.success) {
            updateTrackerUI(data.character);
            renderRecentLogs(data.recent_logs);
            form.reset();
            updateAmountUnit(); // Reset amount label and placeholder after form reset
        }
    });
}

document.addEventListener("click", async (event) => {
    const deleteBtn = event.target.closest(".delete-log-btn");
    if (!deleteBtn) return;

    const entryId = deleteBtn.dataset.entryId;
    if (!entryId) return;

    const response = await fetch(`/delete_health/${entryId}`, {
        method: "POST",
        headers: {
            "X-Requested-With": "XMLHttpRequest",
        },
    });

    const data = await response.json();
    console.log("Delete response:", data);

    if (data.success) {
        updateTrackerUI(data.character);

        const row = deleteBtn.closest("tr");
        const tbody = row ? row.parentElement : null;
        if (row) {
            row.remove();
        }

        if (tbody && tbody.querySelectorAll("tr").length === 0) {
            const category = tbody.id.replace("-logs-body", "");
            const emptyRow = document.createElement("tr");
            emptyRow.className = "empty-row";

            const emptyCell = document.createElement("td");
            emptyCell.colSpan = 4;
            emptyCell.textContent = `No ${category} entries logged yet.`;

            emptyRow.appendChild(emptyCell);
            tbody.appendChild(emptyRow);
        }
    }
});