import os
from flask import Flask, render_template, request, redirect, session, flash, url_for, jsonify
from Database import Database_Logic
from Database.Database_Logic import STAGE_PROGRESSION, STAGE_IMAGES

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "dev_health_tracker_secret_key")

Database_Logic.create_db()

def wants_json():
    return (
        request.headers.get("X-Requested-With") == "XMLHttpRequest"
        or request.accept_mimetypes.best == "application/json"
    )

@app.route("/")
def index():
    if "username" in session:
        return redirect(url_for("home"))
    return redirect(url_for("login"))

@app.route("/logs")
def logs_page():
    if "username" not in session:
        return redirect(url_for("login"))

    username = session["username"]
    character = Database_Logic.get_character_status(username)
    char_image = "icon-images/" + STAGE_IMAGES.get(character["stage"], "Acorn.png")
    recent_logs = Database_Logic.get_recent_logs(username, limit=50)

    return render_template(
        "logs.html",
        username=username,
        character=character,
        char_image=char_image,
        recent_logs=recent_logs,
    )

@app.route("/signup", methods=["GET", "POST"])
def signup():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")

        if not username or not password:
            flash("Please enter both a username and a password.")
            return redirect(url_for("signup"))

        if Database_Logic.register_user(username, password):
            flash("Account created! Your acorn character is ready—log in to begin.")
            return redirect(url_for("login"))

        flash("That username is already taken. Try another.")
        return redirect(url_for("signup"))

    return render_template("signup.html")

@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")

        if Database_Logic.verify_user(username, password):
            session["username"] = username
            return redirect(url_for("home"))

        flash("Invalid username or password.")
        return redirect(url_for("login"))

    return render_template("login.html")

@app.route("/logout")
def logout():
    session.pop("username", None)
    return redirect(url_for("login"))

@app.route("/home")
def home():
    if "username" not in session:
        return redirect(url_for("login"))

    username = session["username"]
    character = Database_Logic.get_character_status(username)
    recent_logs = Database_Logic.get_recent_logs(username, limit=15)

    char_image = "icon-images/" + STAGE_IMAGES.get(character["stage"], "Acorn.png")

    return render_template(
        "index.html",
        username=username,
        character=character,
        char_image=char_image,
        recent_logs=recent_logs,
    )

@app.route("/log_health", methods=["POST"])
def log_health():
    if "username" not in session:
        if wants_json():
            return jsonify({"success": False, "error": "Unauthorized"}), 401
        return redirect(url_for("login"))

    username = session["username"]
    category = request.form.get("category", "").strip().lower()
    raw_calories = request.form.get("calories", "").strip()
    notes = request.form.get("notes", "").strip()

    try:
        calories = float(raw_calories)
        if calories <= 0:
            raise ValueError("Amount must be positive.")
    except (TypeError, ValueError):
        if wants_json():
            return jsonify({"success": False, "error": "Please enter a valid positive number."}), 400
        flash("Please enter a valid positive amount.")
        return redirect(url_for("home"))

    saved = Database_Logic.log_health_entry(username, category, calories, notes)
    if not saved:
        if wants_json():
            return jsonify({"success": False, "error": "Could not save health log."}), 400
        flash("Could not save that log entry.")
        return redirect(url_for("home"))

    character = Database_Logic.get_character_status(username)
    recent_logs = Database_Logic.get_recent_logs(username, limit=15)

    if wants_json():
        return jsonify({
            "success": True,
            "character": character,
            "recent_logs": recent_logs,
        })

    return redirect(url_for("home"))

@app.route("/delete_health/<int:entry_id>", methods=["POST"])
def delete_health(entry_id):
    if "username" not in session:
        if wants_json():
            return jsonify({"success": False, "error": "Unauthorized"}), 401
        return redirect(url_for("login"))

    username = session["username"]
    deleted = Database_Logic.delete_health_entry(username, entry_id)
    if not deleted:
        if wants_json():
            return jsonify({"success": False, "error": "Entry not found or could not be deleted."}), 404
        flash("Could not delete that log entry.")
        return redirect(url_for("home"))

    character = Database_Logic.get_character_status(username)
    recent_logs = Database_Logic.get_recent_logs(username, limit=15)

    if wants_json():
        return jsonify({
            "success": True,
            "character": character,
            "recent_logs": recent_logs,
        })

    return redirect(url_for("home"))

if __name__ == "__main__":
    app.run(debug=True)