const form = document.getElementById("log-health-form");
const logsBody = document.getElementById("recent-logs-body");

function updateTrackerUI(character) {
    if (!character) return;

    if (character.totals) {
        const foodEl = document.getElementById("total-food");
        const waterEl = document.getElementById("total-water");
        const exerciseEl = document.getElementById("total-exercise");
        const sleepEl = document.getElementById("total-sleep");

        if (foodEl) foodEl.textContent = character.totals.food ?? 0;
        if (waterEl) waterEl.textContent = character.totals.water ?? 0;
        if (exerciseEl) exerciseEl.textContent = character.totals.exercise ?? 0;
        if (sleepEl) sleepEl.textContent = character.totals.sleep ?? 0;
    }

    const stageEl = document.getElementById("char-stage");
    const levelEl = document.getElementById("char-level");
    const moodEl = document.getElementById("char-mood");

    if (stageEl) stageEl.textContent = character.stage;
    if (levelEl) levelEl.textContent = character.level;
    if (moodEl) moodEl.textContent = character.mood;
}

function renderRecentLogs(logs) {
    if (!logsBody) return;

    logsBody.innerHTML = "";

    if (!Array.isArray(logs) || logs.length === 0) {
        const emptyRow = document.createElement("tr");
        emptyRow.className = "emptry-row";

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
                "X-Requested-With": "XMLHttpRequest"
            },
        });

        const data = await response.json();
        console.log("Server response:", data);

        if (data.success) {
            updateTrackerUI(data.character);
            renderRecentLogs(data.recent_logs);
            form.reset();
        }
    });
}

if (logsBody) {
    logsBody.addEventListener("click", async (event) => {
        const deleteBtn = event.target.closest(".delete-log-btn");
        if (!deleteBtn) return;

        const entryId = deleteBtn.dataset.entryId;
        if (!entryId) return;

        const response = await fetch(`/delete_health/${entryId}`, {
            method: "POST",
            headers: {
                "X-Requested-With": "XMLHttpRequest"
            },
        });

        const data = await response.json();
        console.log("Delete response:", data);

        if (data.success) {
            updateTrackerUI(data.character);
            renderRecentLogs(data.recent_logs);
        }
    });
}