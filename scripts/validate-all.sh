#!/usr/bin/env bash
# Everything CI checks, in one run: generated manifests in sync, the README's catalog tables,
# agent tool grants, shellcheck and ruff, every plugin's tests, and `claude plugin validate` on
# the marketplace and each plugin. Fails on any error or warning.

set -euo pipefail

cd "$(dirname "$0")/.."

# An inherited NODE_OPTIONS (cmux and some IDE terminals preload their own module) makes every
# node call here fail before it starts; nothing in this repo needs one.
unset NODE_OPTIONS

# Finder writes .DS_Store files into folders it shows. They're gitignored, so they never ship,
# but `claude plugin validate` reads the folder on disk and warns on each.
find plugins -name .DS_Store -delete

if ! command -v claude >/dev/null 2>&1; then
  echo "claude CLI not found on PATH" >&2
  exit 2
fi

failed=0

# plugin.json is generated from marketplace.json; the README's catalog tables mirror it by hand.
if ! python3 scripts/synthesize-plugin-manifests.py --check; then
  failed=1
fi
if ! python3 scripts/check-readme-catalog.py; then
  failed=1
fi

# `claude plugin validate` doesn't check agent tool grants; this does.
if ! python3 scripts/check-agent-tools.py; then
  failed=1
fi

# The three scripts above, against fixture repositories
if ! python3 -m unittest discover -s scripts/tests; then
  failed=1
fi

# Linters. CI installs both; locally a missing one is skipped with a note, not failed.
if command -v shellcheck >/dev/null 2>&1; then
  if git ls-files -z '*.sh' 'scripts/git-hooks/*' | xargs -0 shellcheck -S warning; then
    echo "shellcheck: OK"
  else
    failed=1
  fi
else
  echo "shellcheck: skipped (not installed; brew install shellcheck)"
fi
if command -v ruff >/dev/null 2>&1; then
  if ! ruff check --quiet . ; then
    failed=1
  else
    echo "ruff: OK"
  fi
else
  echo "ruff: skipped (not installed; brew install ruff)"
fi

run_validate() {
  local target="$1"
  local label="$2"
  local out
  if ! out=$(claude plugin validate "$target" 2>&1); then
    echo "=== $label: FAILED ==="
    echo "$out"
    failed=1
    return
  fi
  if echo "$out" | grep -qE '⚠|✖|warning|error'; then
    echo "=== $label: WARNINGS ==="
    echo "$out"
    failed=1
    return
  fi
  echo "$label: OK"
}

run_validate "." "marketplace"

# adv's dispatcher against fake engines (no accounts or network needed)
if ! bash plugins/adv/tests/dispatch-test.sh; then
  failed=1
fi

# knowledgeware's style registry: both layouts, shadowing, markers, loaders
if ! node plugins/knowledgeware/tests/registry-test.js; then
  failed=1
fi

# chartware's SVG geometry lint: templates pass, a broken diagram trips every rule
if ! bash plugins/knowledgeware/tests/svg-lint-test.sh; then
  failed=1
fi

# chartware's diagram digest and fidelity ledger
if ! bash plugins/knowledgeware/tests/diagram-digest-test.sh; then
  failed=1
fi

# slideware's HTML engine: regions, new and refresh, lanes, check, the PowerPoint zip (no browser)
if ! node plugins/knowledgeware/tests/slideware-engine-test.js; then
  failed=1
fi

# knowledgebase's deep-research workflow script, run against fake agents (no Workflow tool, no network)
if ! node plugins/knowledgeware/tests/deep-research-workflow-test.js; then
  failed=1
fi

# research-team: the coordinator, the agents, the format rules and the HTML template still agree (no network, no model)
if ! node plugins/research-team/tests/contract-test.js; then
  failed=1
fi

# animotion: the timeline core, the file handling and checks, and the source index (no browser); then the runtime
# and the playback policy in Chrome (skipped without one)
for t in runtime-test cli-test sources-test render-test policy-test; do
  if ! node "plugins/animotion/tests/$t.js"; then
    failed=1
  fi
done
# animotion carries a copy of slideware's Chrome driver so it works without knowledgeware; the two must not drift
if ! cmp -s <(sed -n '/^"use strict";/,$p' plugins/animotion/scripts/cdp.js | sed 's/animotion-chrome-/slideware-chrome-/') \
            <(sed -n '/^"use strict";/,$p' plugins/knowledgeware/skills/slideware/html/engine/cdp.js); then
  echo "animotion/scripts/cdp.js has drifted from slideware's engine/cdp.js: copy the change across" >&2
  failed=1
fi

for dir in plugins/*/; do
  [ -d "$dir" ] || continue
  run_validate "$dir" "$(basename "$dir")"
done

if [ "$failed" -ne 0 ]; then
  echo
  echo "validation failed" >&2
  exit 1
fi

echo
echo "all manifests passed"
