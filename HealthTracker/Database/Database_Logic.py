import os
from datetime import datetime
import sqlite3
from werkzeug.security import generate_password_hash, check_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "health_tracker.db")

STAGE_PROGRESSION = {
    1: "Acorn",
    2: "Sprout",
    3: "Seedling",
    4: "Sapling",
    5: "Young Tree",
    6: "Juvenile Oak",
    7: "Developing Tree",
    8: "Establishing Oak",
    9: "Grown Oak",
}

STAGE_IMAGES = {
    "Acorn": "Acorn.png",
    "Sprout": "Sprout.png",
    "Seedling": "Seedling.png",
    "Sapling": "Sapling.png",
    "Young Tree": "YoungTree.png",
    "Juvenile Oak": "JuvenileOak.png",
    "Developing Tree": "DevelopingTree.png",
    "Establishing Oak": "EstablishingOak.png",
    "Grown Oak": "GrownOak.png",
}

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_goals_table():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS user_goals (
            user_id INTEGER PRIMARY KEY,
            food_goal REAL,
            water_goal REAL,
            exercise_goal REAL,
            sleep_goal REAL,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
        """
    )
    conn.commit()
    conn.close()

def create_db():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER UNIQUE,
            bio TEXT,
            profile_pic_url TEXT,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_characters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER UNIQUE NOT NULL,
            stage TEXT NOT NULL DEFAULT 'Acorn',
            level INTEGER NOT NULL DEFAULT 1,
            mood TEXT NOT NULL DEFAULT 'ready',
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS health_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            category TEXT NOT NULL,
            calories REAL NOT NULL,
            notes TEXT,
            logged_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )
    """)

    init_goals_table()
    conn.commit()
    conn.close()

def register_user(username, password):
    hashed_password = generate_password_hash(password)

    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO users (username, password) VALUES (?, ?)",
            (username, hashed_password)
        )
        user_id = cursor.lastrowid

        cursor.execute(
            "INSERT INTO profiles (user_id, bio) VALUES (?, ?)",
            (user_id, "")
        )

        cursor.execute(
            "INSERT INTO user_characters (user_id, stage, level, mood) VALUES (?, 'Acorn', 1, 'ready')",
            (user_id,)
        )

        conn.commit()
        return True
    except sqlite3.IntegrityError:
        conn.rollback()
        return False
    finally:
        conn.close()

def verify_user(username, password):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT password FROM users WHERE username = ?", (username,))
    row = cursor.fetchone()
    conn.close()

    if row:
        return check_password_hash(row["password"], password)
    return False

def get_user_id(username):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM users WHERE username = ?", (username,))
    row = cursor.fetchone()
    conn.close()
    return row["id"] if row else None

def log_health_entry(username, category, calories, notes=""):
    valid_categories = {"food", "water", "exercise", "sleep"}
    if category not in valid_categories:
        return False

    user_id = get_user_id(username)
    if not user_id:
        return False

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO health_logs (user_id, category, calories, notes)
        VALUES (?, ?, ?, ?)
        """,
        (user_id, category, float(calories), notes.strip())
    )
    conn.commit()
    conn.close()

    refresh_character_state(username)
    return True

def get_daily_summary(username):
    """Returns today's totals per category for the logged-in user."""
    user_id = get_user_id(username)
    summary = {"food": 0.0, "water": 0.0, "exercise": 0.0, "sleep": 0.0}
    if not user_id:
        return summary

    today_local = datetime.now().astimezone().strftime("%Y-%m-%d")

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT category, COALESCE(SUM(calories), 0) AS total
        FROM health_logs
        WHERE user_id = ? AND date(logged_at, 'localtime') = ?
        GROUP BY category
        """,
        (user_id, today_local)
    )
    for row in cursor.fetchall():
        cat = row["category"]
        if cat in summary:
            summary[cat] = round(float(row["total"]), 1)
    conn.close()
    return summary

def refresh_character_state(username, goals=None):
    """Updates level, stage, and mood in user_characters based on today's logs."""
    user_id = get_user_id(username)
    if not user_id:
        return None

    totals = get_daily_summary(username)
    progression = calculate_points_and_level(totals, goals=goals)
    level = progression["level"]
    stage_num = min(max(1, progression["stage_index"] + 1), len(STAGE_PROGRESSION))
    stage_num = max(1, stage_num)
    stage = STAGE_PROGRESSION[stage_num]

    points = progression["points"]
    if points >= 10:
        mood = "thriving"
    elif points >= 1:
        mood = "active"
    else:
        mood = "ready"

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        UPDATE user_characters
        SET stage = ?, level = ?, mood = ?
        WHERE user_id = ?
        """,
        (stage, level, mood, user_id)
    )
    conn.commit()
    conn.close()

    return get_character_status(username)

def get_character_status(username):
    user_id = get_user_id(username)
    if not user_id:
        return None

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT stage, level, mood
        FROM user_characters
        WHERE user_id = ?
        """,
        (user_id,)
    )
    row = cursor.fetchone()
    conn.close()

    totals = get_daily_summary(username)
    goals = get_user_goals(username)
    progression = calculate_points_and_level(totals, goals=goals)

    points = progression["points"]
    level = progression["level"] if row else 1
    stage = row["stage"] if row else "Acorn"
    mood = row["mood"] if row else "ready"

    points_per_level = 50
    points_into_level = points % points_per_level
    points_to_next_level = (
        points_per_level if points_into_level == 0 and points > 0
        else points_per_level - points_into_level
    )

    stage_num = min(max(1, progression["stage_index"] + 1), len(STAGE_PROGRESSION))
    if stage_num < len(STAGE_PROGRESSION):
        next_stage = STAGE_PROGRESSION[stage_num + 1]
        next_stage_level = (stage_num * 4) + 1
    else:
        next_stage = None
        next_stage_level = None

    return {
        "stage": stage,
        "level": level,
        "mood": mood,
        "totals": totals,
        "points": points,
        "points_into_level": points_into_level,
        "points_to_next_level": points_to_next_level,
        "next_stage": next_stage,
        "next_stage_level": next_stage_level,
    }

def get_recent_logs(username, limit=15):
    user_id = get_user_id(username)
    if not user_id:
        return []

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT id, category, calories, notes, logged_at
        FROM health_logs
        WHERE user_id = ?
        ORDER BY logged_at DESC, id DESC
        LIMIT ?
        """,
        (user_id, limit)
    )
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows

def delete_health_entry(username, entry_id):
    user_id = get_user_id(username)
    if not user_id:
        return False

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "DELETE FROM health_logs WHERE id = ? AND user_id = ?",
        (entry_id, user_id)
    )
    deleted_rows = cursor.rowcount
    conn.commit()
    conn.close()

    if deleted_rows == 0:
        return False

    refresh_character_state(username)
    return True

def calculate_points_and_level(totals, goals=None):
    goals = goals or {}

    food_pts = int(totals.get("food", 0) // 500)
    water_pts = int(totals.get("water", 0) // 32) * 2
    exercise_pts = int(totals.get("exercise", 0) // 60) * 4
    sleep_pts = int(totals.get("sleep", 0) // 4) * 5

    points = food_pts + water_pts + exercise_pts + sleep_pts

    if goals.get("food") is not None and totals.get("food", 0) > goals["food"]:
        points -= 1
    if goals.get("water") is not None and totals.get("water", 0) < goals["water"]:
        points -= 1
    if goals.get("exercise") is not None and totals.get("exercise", 0) < goals["exercise"]:
        points -= 1
    if goals.get("sleep") is not None and totals.get("sleep", 0) < goals["sleep"]:
        points -= 1

    points = max(0, points)
    level = 1 + (points // 50)
    stage_index = (level - 1) // 4

    return {
        "points": points,
        "level": level,
        "stage_index": stage_index,
    }

def get_user_goals(username):
    user_id = get_user_id(username)
    if not user_id:
        return {"food": None, "water": None, "exercise": None, "sleep": None}

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT food_goal, water_goal, exercise_goal, sleep_goal
        FROM user_goals
        WHERE user_id = ?
        """,
        (user_id,),
    )
    row = cursor.fetchone()
    conn.close()

    if not row:
        return {"food": None, "water": None, "exercise": None, "sleep": None}

    return {
        "food": row[0],
        "water": row[1],
        "exercise": row[2],
        "sleep": row[3],
    }

def save_user_goals(username, food=None, water=None, exercise=None, sleep=None):
    user_id = get_user_id(username)
    if not user_id:
        return False

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO user_goals (user_id, food_goal, water_goal, exercise_goal, sleep_goal)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
            food_goal = excluded.food_goal,
            water_goal = excluded.water_goal,
            exercise_goal = excluded.exercise_goal,
            sleep_goal = excluded.sleep_goal
        """,
        (user_id, food, water, exercise, sleep),
    )
    conn.commit()
    conn.close()
    return True

if __name__ == "__main__":
    create_db()
    print("Database initialized at:", DB_PATH)