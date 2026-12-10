const form = document.querySelector("#eventForm");
const userType = document.querySelector("#userType");
const iNumberContainer = document.querySelector("#iNumberContainer");
const accessCodeContainer = document.querySelector("#accessCodeContainer");
const studentIdInput = document.querySelector("#studentId");
const accessCodeInput = document.querySelector("#accessCode");
const output = document.querySelector("#output");

function updateFields() {
    const value = userType.value;
    if (value === "student") {
        iNumberContainer.hidden = false;
        accessCodeContainer.hidden = true;
        accessCodeInput.value = "";
    } else if (value === "guest") {
        iNumberContainer.hidden = true;
        accessCodeContainer.hidden = false;
        studentIdInput.value = "";
    } else {
        iNumberContainer.hidden = true;
        accessCodeContainer.hidden = true;
        studentIdInput.value = "";
        accessCodeInput.value = "";
    }
}
userType.addEventListener("change", updateFields);
updateFields(); // Call the function initially to set the correct visibility based on the default selection

// Ensure they choose a date later than the current date
function isPastOrTodayDate(value) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const chosen = new Date(value + "T00:00:00");
    return chosen < today;
}

form.addEventListener("submit", function (event) {
    event.preventDefault();
    output.textContent = "";

    const firstName = form.firstName.value.trim();
    const lastName = form.lastName.value.trim();
    const email = form.email.value.trim();
    const type = userType.value;
    const eventDate = form.eventDate.value;
    const studentId = studentIdInput.value.trim();
    const accessCode = accessCodeInput.value.trim();

    if (isPastOrTodayDate(eventDate)) {
        output.textContent = "Please choose a later date.";
        return;
    }

    if (type === "student" && !/^\d{9}$/.test(studentId)) {
        output.textContent = "Please enter a valid 9-digit I-number.";
        studentIdInput.focus();
        return;
    }

    if (type === "guest" && accessCode !== "EVENT131") {
        output.textContent = "Please enter the valid access code.";
        accessCodeInput.focus();
        return;
    }

    const credentialLabel = type === "student" ? "Student I#" : "Access Code";
    const credentialValue = type === "student" ? studentId : accessCode;

    output.innerHTML = `
        <h2>Ticket Confirmed</h2>
        <p>${firstName} ${lastName}</p>
        <p>Email: ${email}</p>
        <p>Event Date: ${eventDate}</p>
        <p>Type: ${type}</p>
        <p>${credentialLabel}: ${credentialValue}</p>
  `;

    form.reset();
    updateNotesField();
});