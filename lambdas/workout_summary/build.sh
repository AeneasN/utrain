#!/usr/bin/env bash
# Package the workout summary Lambda into dist/workout_summary.zip for Terraform.
#
#   ./build.sh
#
# The zip holds the function's own modules plus its runtime dependencies (pg8000 and
# friends, all pure Python), flat at the zip root, which is the layout Lambda expects.
# Tests, run_local.py and dev dependencies are left out.
set -euo pipefail

cd "$(dirname "$0")"

rm -rf build dist
mkdir -p build dist

python3 -m pip install --quiet --disable-pip-version-check --no-warn-conflicts \
  --requirement requirements.txt --target build
cp handler.py db.py summary.py sample_data.py sample_data.json build/

# Bytecode caches are rebuilt by Lambda anyway; leave them out of the zip.
find build -name '__pycache__' -type d -prune -exec rm -rf {} +

(cd build && zip -q -r -X ../dist/workout_summary.zip .)
echo "Built $(pwd)/dist/workout_summary.zip ($(du -h dist/workout_summary.zip | cut -f1))"
