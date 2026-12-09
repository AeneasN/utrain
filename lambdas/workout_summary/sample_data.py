"""Sample-data source for the workout summary Lambda (DATA_SOURCE=sample).

Reads made-up workouts from sample_data.json, bundled in the zip, and returns them in the
same shapes as db.fetch_workouts / db.fetch_previous_scores. This lets the Lambda run in AWS
before it can reach a real database.
"""

import datetime as dt
import json
import pathlib
from decimal import Decimal

from summary import top_set_score

SAMPLE_FILE = pathlib.Path(__file__).with_name("sample_data.json")


def load(path=SAMPLE_FILE):
    """All sample workouts, with dates and loads parsed like the database returns them."""
    workouts = json.loads(pathlib.Path(path).read_text())["workouts"]
    for w in workouts:
        w["date"] = dt.date.fromisoformat(w["date"])
        for e in w["entries"]:
            e["load"] = None if e["load"] is None else Decimal(e["load"])
    return workouts


def fetch_workouts(workouts, day):
    """Workouts logged on `day`, in id order (same as db.DAY_ENTRIES_SQL)."""
    return sorted(
        (w for w in workouts if w["date"] == day), key=lambda w: w["workout_session_id"]
    )


def fetch_previous_scores(workouts, day):
    """For each (client, exercise) trained on `day`: the top-set score from the most recent
    earlier workout that included that exercise (same as db.LAST_TIME_SQL)."""
    clients_today = {w["client_id"] for w in workouts if w["date"] == day}
    earlier = sorted(
        (w for w in workouts if w["date"] < day and w["client_id"] in clients_today),
        key=lambda w: (w["date"], w["workout_session_id"]),
    )
    last_entries = {}  # later workouts overwrite earlier ones
    for w in earlier:
        per_exercise = {}
        for e in w["entries"]:
            per_exercise.setdefault(e["exercise_id"], []).append(e)
        for ex_id, entries in per_exercise.items():
            last_entries[(w["client_id"], ex_id)] = entries
    return {key: top_set_score(entries) for key, entries in last_entries.items()}
