"""AWS Lambda entry point: build yesterday's workout summaries.

Run daily by an EventBridge schedule. The scheduled event carries no date, so the
function summarizes yesterday (UTC). To summarize a specific day, invoke it by hand
with {"date": "2026-12-02"}.

DATA_SOURCE picks where workouts come from: "postgres" (default) or "sample", which reads
the bundled sample_data.json so the function can run in AWS without a database.

Logs are single-line JSON so CloudWatch Logs Insights can filter on fields, e.g.
    fields @timestamp, event, workouts | filter event = "summary_built"
Only counts are logged, never workout contents.
"""

import datetime as dt
import json
import logging
import os
import time

import db
import sample_data
import summary


class JsonFormatter(logging.Formatter):
    def format(self, record):
        out = {
            "level": record.levelname,
            "event": record.getMessage(),
            "request_id": getattr(record, "request_id", None),
        }
        out.update(getattr(record, "fields", {}))
        if record.exc_info:
            out["error"] = repr(record.exc_info[1])
            out["traceback"] = self.formatException(record.exc_info)
        return json.dumps(out, default=str)


def _setup_logging():
    root = logging.getLogger()
    if not root.handlers:  # running locally; Lambda installs its own handler
        root.addHandler(logging.StreamHandler())
    for h in root.handlers:
        h.setFormatter(JsonFormatter())
    root.setLevel(logging.INFO)
    return logging.getLogger("workout_summary")


log = _setup_logging()


def _target_day(event):
    if isinstance(event, dict) and event.get("date"):
        return dt.date.fromisoformat(event["date"])
    return dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=1)


def _fetch(source, day):
    """(workouts, previous_scores) for `day` from the configured data source."""
    if source == "sample":
        data = sample_data.load()
        return sample_data.fetch_workouts(data, day), sample_data.fetch_previous_scores(data, day)
    if source != "postgres":
        raise ValueError(f"DATA_SOURCE must be 'postgres' or 'sample', got {source!r}")
    conn = db.connect()
    try:
        return db.fetch_workouts(conn, day), db.fetch_previous_scores(conn, day)
    finally:
        conn.close()


def lambda_handler(event, context):
    request_id = getattr(context, "aws_request_id", "local")
    ctx = {"request_id": request_id}
    started = time.monotonic()

    try:
        # Kill switch for proving the CloudWatch alarm works (menu item 3).
        if os.environ.get("FORCE_FAIL") == "true":
            raise RuntimeError("FORCE_FAIL=true: failing on purpose to test the alarm")

        day = _target_day(event)
        source = os.environ.get("DATA_SOURCE", "postgres")
        log.info("summary_started", extra={**ctx, "fields": {"date": day, "source": source}})

        workouts, previous = _fetch(source, day)

        posts, llm = summary.build_summaries(workouts, previous)

        log.info(
            "summary_built",
            extra={
                **ctx,
                "fields": {
                    "date": day,
                    "workouts": len(workouts),
                    "clients": len({w["client_id"] for w in workouts}),
                    "stars": sum(p["star_count"] for p in posts),
                    "duration_ms": round((time.monotonic() - started) * 1000),
                },
            },
        )
        return {"date": day.isoformat(), "posts": posts, "llm": llm}

    except Exception:
        log.exception("summary_failed", extra=ctx)
        raise  # re-raise so Lambda counts it in the CloudWatch Errors metric
