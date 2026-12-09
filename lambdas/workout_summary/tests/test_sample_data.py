import datetime as dt
import json
import sys
from decimal import Decimal
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import handler  # noqa: E402
import sample_data  # noqa: E402

DAY = dt.date(2026, 12, 2)


def write_sample(tmp_path, workouts):
    path = tmp_path / "sample.json"
    path.write_text(json.dumps({"workouts": workouts}))
    return path


def w(ws_id, client_id, date, entries, name="Session"):
    return {
        "workout_session_id": ws_id,
        "client_id": client_id,
        "date": date,
        "session_name": name,
        "entries": [
            {"exercise_id": ex, "name": f"Ex{ex}", "sets": s, "reps": r, "load": load}
            for ex, s, r, load in entries
        ],
    }


def test_bundled_sample_file_parses_dates_and_loads():
    data = sample_data.load()
    assert data, "sample_data.json should not be empty"
    assert all(isinstance(x["date"], dt.date) for x in data)
    loads = [e["load"] for x in data for e in x["entries"] if e["load"] is not None]
    assert loads and all(isinstance(v, Decimal) for v in loads)


def test_fetch_workouts_returns_only_that_day_in_id_order(tmp_path):
    path = write_sample(
        tmp_path,
        [
            w(9, 1, "2026-12-02", [(1, 1, 5, "100")]),
            w(3, 2, "2026-12-02", [(1, 1, 5, "50")]),
            w(1, 1, "2026-12-01", [(1, 1, 5, "90")]),
        ],
    )
    got = sample_data.fetch_workouts(sample_data.load(path), DAY)
    assert [x["workout_session_id"] for x in got] == [3, 9]


def test_previous_scores_use_most_recent_earlier_workout_per_exercise(tmp_path):
    path = write_sample(
        tmp_path,
        [
            w(1, 1, "2026-11-20", [(1, 1, 5, "120"), (2, 1, 10, None)]),  # older squat: ignored
            w(2, 1, "2026-11-27", [(1, 1, 5, "100"), (1, 1, 3, "110")]),  # latest squat
            w(3, 1, "2026-12-02", [(1, 1, 5, "105")]),  # today: not "last time"
            w(4, 2, "2026-11-27", [(1, 1, 5, "60")]),  # client 2 not training today
            w(5, 1, "2026-12-03", [(1, 1, 5, "200")]),  # future: ignored
        ],
    )
    got = sample_data.fetch_previous_scores(sample_data.load(path), DAY)
    assert got == {
        (1, 1): ("load_x_reps", Decimal("500")),  # max(100x5, 110x3), not the older 120x5
        (1, 2): ("reps", 10),
    }


def test_handler_with_sample_source_builds_summaries(monkeypatch):
    monkeypatch.setenv("DATA_SOURCE", "sample")
    monkeypatch.delenv("FORCE_FAIL", raising=False)

    result = handler.lambda_handler({"date": "2026-12-02"}, None)

    assert result["date"] == "2026-12-02"
    by_client = {p["client_id"]: p for p in result["posts"]}
    assert set(by_client) == {1, 2}
    # Client 1: squat 100x5 beats 97.5x5; RDL 72.5x8 is below 75x8; lunges 14 beat 12 reps.
    stars1 = {e["name"]: e["star"] for e in by_client[1]["exercises"]}
    assert stars1 == {"Back Squat": True, "Romanian Deadlift": False, "Walking Lunge": True}
    # Client 2: bench up, pull-ups down, overhead press is new (no star).
    stars2 = {e["name"]: e["star"] for e in by_client[2]["exercises"]}
    assert stars2 == {"Bench Press": True, "Pull-up": False, "Overhead Press": False}


def test_handler_rejects_unknown_data_source(monkeypatch):
    monkeypatch.setenv("DATA_SOURCE", "mysql")
    monkeypatch.delenv("FORCE_FAIL", raising=False)
    with pytest.raises(ValueError, match="DATA_SOURCE"):
        handler.lambda_handler({"date": "2026-12-02"}, None)
