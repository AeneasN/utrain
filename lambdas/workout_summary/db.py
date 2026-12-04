"""PostgreSQL access for the workout summary Lambda.

Uses pg8000 (pure Python), so the deployment zip needs no compiled drivers.
Connection settings use the same variable names as the repo's .env.
"""

import os

import pg8000.native

from summary import top_set_score

# Every entry logged on the target day, grouped by workout in logging order.
DAY_ENTRIES_SQL = """
SELECT ws.id, ws.client_id, ws.session_date, s.name,
       we.exercise_id, e.name, we.sets, we.reps, we.load
FROM workout_sessions ws
JOIN sessions s         ON s.id = ws.session_id
JOIN workout_entries we ON we.session_id = ws.id
JOIN exercises e        ON e.id = we.exercise_id
WHERE ws.session_date = :day
ORDER BY ws.id, we.id
"""

# For each (client, exercise) trained on the target day: the entries from the most
# recent earlier workout that included that exercise ("last time").
LAST_TIME_SQL = """
WITH last_time AS (
    SELECT DISTINCT ON (ws.client_id, we.exercise_id)
           ws.client_id, we.exercise_id, ws.id AS ws_id
    FROM workout_sessions ws
    JOIN workout_entries we ON we.session_id = ws.id
    WHERE ws.session_date < :day
      AND ws.client_id IN (SELECT client_id FROM workout_sessions WHERE session_date = :day)
    ORDER BY ws.client_id, we.exercise_id, ws.session_date DESC, ws.id DESC
)
SELECT lt.client_id, lt.exercise_id, we.sets, we.reps, we.load
FROM last_time lt
JOIN workout_entries we ON we.session_id = lt.ws_id AND we.exercise_id = lt.exercise_id
"""


def connect():
    return pg8000.native.Connection(
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
        host=os.environ.get("DB_HOST", "localhost"),
        port=int(os.environ.get("DB_PORT", "5432")),
        database=os.environ.get("POSTGRES_DB", "trainer_app"),
        timeout=10,
    )


def fetch_workouts(conn, day):
    workouts = {}
    for ws_id, client_id, date, session_name, ex_id, ex_name, sets, reps, load in conn.run(
        DAY_ENTRIES_SQL, day=day
    ):
        w = workouts.setdefault(
            ws_id,
            {
                "workout_session_id": ws_id,
                "client_id": client_id,
                "date": date,
                "session_name": session_name,
                "entries": [],
            },
        )
        w["entries"].append(
            {"exercise_id": ex_id, "name": ex_name, "sets": sets, "reps": reps, "load": load}
        )
    return list(workouts.values())  # dicts keep insertion order = ORDER BY ws.id


def fetch_previous_scores(conn, day):
    rows = {}
    for client_id, ex_id, sets, reps, load in conn.run(LAST_TIME_SQL, day=day):
        rows.setdefault((client_id, ex_id), []).append({"sets": sets, "reps": reps, "load": load})
    return {key: top_set_score(entries) for key, entries in rows.items()}
