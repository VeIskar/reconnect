#!/usr/bin/env bash
# Usage: bash scripts/gate.sh                      part from .bk-area; without it, all
#        bash scripts/gate.sh all                  web, api and data
#        bash scripts/gate.sh web|api|data [args]  one part; args go to vitest or pytest
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PY="$ROOT/backend/.venv/bin/python"
SETUP_HINT='run the setup command from AGENTS.md "Commands"'

failed=()
passed=()

step() {
  echo
  echo "--- $*"
  "$@"
}

# A part that is not there must not look like a part that passed.
require() {
  local path="$1"
  if [ ! -e "$ROOT/$path" ]; then
    echo "gate: $path is missing ($SETUP_HINT)" >&2
    return 1
  fi
}

run_vitest() {
  local report status
  report="$(mktemp)"
  npx vitest run --reporter=default --reporter=json --outputFile.json="$report" "$@"
  status=$?
  # vitest exits 0 when a -t filter skips every test, so count what really ran.
  if [ "$status" -eq 0 ]; then
    node -e '
      const report = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"))
      if (report.numPassedTests < 1) {
        console.error("gate: vitest ran no test (the filter matched nothing)")
        process.exit(1)
      }
    ' "$report"
    status=$?
  fi
  rm -f "$report"
  return "$status"
}

gate_web() {
  require frontend/package.json || return 1
  require frontend/node_modules || return 1
  cd "$ROOT/frontend" || return 1
  step npm run lint || return 1
  step npm run typecheck || return 1
  step run_vitest "$@" || return 1
}

# pytest exits 5 when it collects no test, so a filter that matches nothing fails here.
gate_python() {
  local dir="$1"
  shift
  require backend/.venv/bin/python || return 1
  require "$dir/tests" || return 1
  cd "$ROOT/$dir" || return 1
  step "$PY" -m ruff check . || return 1
  step "$PY" -m pytest "$@" || return 1
}

gate_api() {
  require backend/app/main.py || return 1
  gate_python backend "$@"
}

gate_data() {
  gate_python data "$@"
}

run_part() {
  local part="$1"
  shift
  echo
  echo "=== gate: $part"
  if (set -o pipefail; "gate_$part" "$@"); then
    passed+=("$part")
  else
    failed+=("$part")
  fi
}

if [ "$#" -gt 0 ]; then
  part="$1"
  shift
elif [ -f "$ROOT/.bk-area" ]; then
  part="$(tr -d '[:space:]' <"$ROOT/.bk-area")"
  echo "gate: area '$part' from .bk-area"
else
  part=all
fi

case "$part" in
  all)
    if [ "$#" -gt 0 ]; then
      echo "gate: 'all' takes no arguments; pass them to one part (web, api or data)" >&2
      exit 2
    fi
    run_part web
    run_part api
    run_part data
    ;;
  web | api | data)
    run_part "$part" "$@"
    ;;
  *)
    echo "gate: unknown part '$part' (expected all, web, api or data)" >&2
    exit 2
    ;;
esac

echo
# The ${x[@]+...} form keeps an empty array from tripping set -u on bash older than 4.4.
for name in ${passed[@]+"${passed[@]}"}; do echo "PASS $name"; done
for name in ${failed[@]+"${failed[@]}"}; do echo "FAIL $name"; done

if [ "${#failed[@]}" -gt 0 ]; then
  echo "GATE FAIL"
  exit 1
fi
echo "GATE PASS"
