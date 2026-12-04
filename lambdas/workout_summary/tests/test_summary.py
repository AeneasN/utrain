import datetime as dt
import json
import logging
import sys
from decimal import Decimal
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import summary  # noqa: E402

DAY = dt.date(2026, 12, 2)


def entry(ex_id, name, sets, reps, load):
    return {
        "exercise_id": ex_id,
        "name": name,
        "sets": sets,
        "reps": reps,
        "load": None if load is None else Decimal(str(load)),
    }


def workout(entries, ws_id=41, client_id=7, name="Lower A"):
    return {
        "workout_session_id": ws_id,
        "client_id": client_id,
        "date": DAY,
        "session_name": name,
        "entries": entries,
    }


def test_star_when_weight_x_reps_beats_last_time():
    w = workout([entry(1, "Back Squat", 3, 5, 105), entry(2, "Bench Press", 3, 8, 60)])
    previous = {
        (7, 1): ("load_x_reps", Decimal(500)),  # 100 x 5 last time -> 105 x 5 beats it
        (7, 2): ("load_x_reps", Decimal(480)),  # 60 x 8 last time -> equal, no star
    }
    posts, _ = summary.build_summaries([w], previous)
    stars = {e["name"]: e["star"] for e in posts[0]["exercises"]}
    assert stars == {"Back Squat": True, "Bench Press": False}
    assert posts[0]["star_count"] == 1


def test_more_reps_at_lower_weight_can_still_star():
    w = workout([entry(1, "Back Squat", 3, 8, 90)])  # 720 > 500
    posts, _ = summary.build_summaries([w], {(7, 1): ("load_x_reps", Decimal(500))})
    assert posts[0]["exercises"][0]["star"] is True


def test_first_time_doing_an_exercise_gets_no_star():
    posts, _ = summary.build_summaries([workout([entry(1, "Back Squat", 3, 5, 100)])], {})
    assert posts[0]["exercises"][0]["star"] is False


def test_bodyweight_exercises_compare_reps():
    w = workout([entry(9, "Pull-up", 3, 10, None)])
    posts, _ = summary.build_summaries([w], {(7, 9): ("reps", 8)})
    assert posts[0]["exercises"][0]["star"] is True


def test_star_uses_best_set_across_multiple_rows():
    w = workout([entry(1, "Back Squat", 3, 5, 100), entry(1, "Back Squat", 1, 3, 120)])
    # best set is 100 x 5 = 500 (beats 120 x 3 = 360), so 500 > 499 earns a star
    posts, llm = summary.build_summaries([w], {(7, 1): ("load_x_reps", Decimal(499))})
    assert posts[0]["exercises"] == [
        {"name": "Back Squat", "sets": "3x5@100, 1x3@120", "star": True}
    ]
    assert llm[0]["x"] == {"Back Squat": "3x5@100,1x3@120"}


def test_second_workout_same_day_compares_against_first():
    first = workout([entry(1, "Back Squat", 3, 5, 100)], ws_id=41)
    second = workout([entry(1, "Back Squat", 3, 5, 110)], ws_id=42)
    posts, _ = summary.build_summaries([first, second], {})
    assert [p["exercises"][0]["star"] for p in posts] == [False, True]


def test_clients_do_not_share_history():
    a = workout([entry(1, "Back Squat", 3, 5, 100)], ws_id=41, client_id=7)
    b = workout([entry(1, "Back Squat", 3, 5, 200)], ws_id=42, client_id=8)
    posts, _ = summary.build_summaries([a, b], {})
    assert [p["exercises"][0]["star"] for p in posts] == [False, False]


def test_post_text_is_a_stylized_list():
    w = workout([entry(1, "Back Squat", 3, 5, 105), entry(9, "Pull-up", 3, 8, None)])
    posts, _ = summary.build_summaries([w], {(7, 1): ("load_x_reps", Decimal(500))})
    assert posts[0]["text"] == (
        "Lower A · 2026-12-02\n"
        "★ Back Squat — 3×5 @ 105\n"
        "  Pull-up — 3×8"
    )


def test_llm_object_is_compact_and_complete():
    w = workout([
        entry(1, "Back Squat", 3, 5, 102.5),
        entry(9, "Pull-up", 3, 8, None),
        entry(1, "Back Squat", 1, 3, 110),
    ])
    _, llm = summary.build_summaries([w], {})
    assert llm[0] == {
        "d": "2026-12-02",
        "c": 7,
        "s": "Lower A",
        "x": {"Back Squat": "3x5@102.5,1x3@110", "Pull-up": "3x8"},
    }
    assert len(json.dumps(llm[0], separators=(",", ":"), ensure_ascii=False)) < 100


def test_handler_reraises_and_logs_json_when_forced_to_fail(monkeypatch, caplog):
    import handler

    monkeypatch.setenv("FORCE_FAIL", "true")
    with pytest.raises(RuntimeError, match="FORCE_FAIL"):
        handler.lambda_handler({}, None)

    record = [r for r in caplog.records if r.levelno == logging.ERROR][-1]
    logged = json.loads(handler.JsonFormatter().format(record))
    assert logged["level"] == "ERROR"
    assert logged["event"] == "summary_failed"
    assert "FORCE_FAIL" in logged["error"]
