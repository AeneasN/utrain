"""Builds the two per-workout summary objects.

Pure functions only: no database, no AWS. That keeps this file easy to unit test.

Input: a list of workouts, each shaped like
    {
        "workout_session_id": 41,
        "client_id": 7,
        "date": date(2026, 12, 2),
        "session_name": "Lower A",
        "entries": [  # in the order they were logged
            {"exercise_id": 3, "name": "Back Squat", "sets": 3, "reps": 5, "load": Decimal("100.00")},
            ...
        ],
    }

Output, per workout:
  - a POST object: a stylized exercise list, with a star on every exercise
    whose best weight x reps beat the last time this client did it
  - an LLM object: as few tokens as possible, but every set/rep/load kept
"""

from decimal import Decimal

STAR = "★"

# Prepend this once to a prompt that contains LLM objects, so the model knows the short keys.
LLM_LEGEND = (
    "Workout log format: d=date, c=client id, s=session name, "
    'x={exercise: "SETSxREPS@LOAD, ..."}; no @LOAD means bodyweight.'
)


def _fmt_load(load):
    """100.00 -> '100', 62.50 -> '62.5'."""
    return format(Decimal(str(load)).normalize(), "f")


def _set_str(entry):
    """One entry row -> '3x5@100' (or '3x8' with no load)."""
    sets = entry["sets"] if entry["sets"] is not None else 1
    reps = entry["reps"] if entry["reps"] is not None else "?"
    out = f"{sets}x{reps}"
    if entry["load"]:
        out += f"@{_fmt_load(entry['load'])}"
    return out


def top_set_score(entries):
    """The best single set for one exercise, as (kind, value).

    Weighted work scores load x reps. If no row has a load (bodyweight work like
    pull-ups) it scores reps instead, so those exercises can still earn a star.
    """
    loaded = [Decimal(str(e["load"])) * e["reps"] for e in entries if e["reps"] and e["load"]]
    if loaded:
        return ("load_x_reps", max(loaded))
    reps = [e["reps"] for e in entries if e["reps"]]
    return ("reps", max(reps)) if reps else None


def improved(current, previous):
    """Star rule: beat last time, measured the same way. First time ever = no star."""
    return (
        current is not None
        and previous is not None
        and current[0] == previous[0]
        and current[1] > previous[1]
    )


def _group_by_exercise(entries):
    """{exercise_id: {"name": ..., "entries": [...]}} in first-logged order."""
    groups = {}
    for e in entries:
        groups.setdefault(e["exercise_id"], {"name": e["name"], "entries": []})["entries"].append(e)
    return groups


def build_post(workout, groups, stars):
    exercises = []
    lines = [f"{workout['session_name'] or 'Workout'} · {workout['date'].isoformat()}"]
    for ex_id, g in groups.items():
        sets = ", ".join(_set_str(e) for e in g["entries"])
        star = stars[ex_id]
        exercises.append({"name": g["name"], "sets": sets, "star": star})
        pretty = sets.replace("x", "×").replace("@", " @ ")
        lines.append(f"{STAR if star else ' '} {g['name']} — {pretty}")
    return {
        "workout_session_id": workout["workout_session_id"],
        "client_id": workout["client_id"],
        "date": workout["date"].isoformat(),
        "title": workout["session_name"],
        "exercises": exercises,
        "star_count": sum(stars.values()),
        "text": "\n".join(lines),
    }


def build_llm(workout, groups):
    x = {}
    for g in groups.values():
        sets = ",".join(_set_str(e) for e in g["entries"])
        # Two exercise ids with the same name: merge rather than overwrite.
        x[g["name"]] = f"{x[g['name']]},{sets}" if g["name"] in x else sets
    out = {"d": workout["date"].isoformat(), "c": workout["client_id"]}
    if workout["session_name"]:
        out["s"] = workout["session_name"]
    out["x"] = x
    return out


def build_summaries(workouts, previous_scores):
    """Build (posts, llm_objects) for a day's workouts.

    previous_scores: {(client_id, exercise_id): score} from before this day.
    Workouts are processed in order and each one updates the history, so a
    client's second workout of the day is compared against their first.
    """
    history = dict(previous_scores)
    posts, llm = [], []
    for w in workouts:
        groups = _group_by_exercise(w["entries"])
        stars = {}
        for ex_id, g in groups.items():
            key = (w["client_id"], ex_id)
            score = top_set_score(g["entries"])
            stars[ex_id] = improved(score, history.get(key))
            if score is not None:
                history[key] = score
        posts.append(build_post(w, groups, stars))
        llm.append(build_llm(w, groups))
    return posts, llm
