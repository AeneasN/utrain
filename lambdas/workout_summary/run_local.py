"""Run the Lambda against the local Docker Postgres.

    python run_local.py              # yesterday
    python run_local.py 2026-12-02   # a specific day

Reads DB credentials from the repo's .env (same file docker-compose uses).
"""

import json
import os
import pathlib
import sys

ENV_FILE = pathlib.Path(__file__).resolve().parents[2] / ".env"

for line in ENV_FILE.read_text().splitlines():
    line = line.strip()
    if line and not line.startswith("#") and "=" in line:
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())

from handler import lambda_handler  # noqa: E402  (import after env is loaded)

event = {"date": sys.argv[1]} if len(sys.argv) > 1 else {}
result = lambda_handler(event, None)

print(json.dumps(result, indent=2, ensure_ascii=False))
for post in result["posts"]:
    print("\n" + post["text"])
