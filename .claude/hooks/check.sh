#!/bin/bash
# Stop hook: typecheck and tests must pass before Claude finishes.
# First failure  -> exit 2, Claude gets the output and keeps working.
# Second failure -> Claude may stop, but the user sees a warning (avoids an endless loop).

input=$(cat)
warn() { jq -n --arg m "$1" '{systemMessage: $m}'; exit 0; }

# Use the checkout Claude works in (may be a worktree), else the project root.
cwd=$(jq -r '.cwd // empty' <<<"$input")
root=$(git -C "${cwd:-.}" rev-parse --show-toplevel 2>/dev/null)
[ -f "$root/vite.config.ts" ] || root=$CLAUDE_PROJECT_DIR
cd "$root" || warn "Stop hook: project folder not found, checks did not run."

# node is not on the default PATH on this machine (see CLAUDE.md)
export PATH="$HOME/.local/node-v26.14.0-darwin-arm64/bin:$PATH"
command -v npm >/dev/null || warn "Stop hook: npm not found, checks did not run."
[ -d node_modules ] || warn "Stop hook: node_modules is missing in $root, checks did not run."

failed=""
out=$(npm run -s typecheck 2>&1) || failed+="TYPECHECK FAILED"$'\n'"$(tail -n 40 <<<"$out")"$'\n'
out=$(NO_COLOR=1 npm run -s test 2>&1) || failed+="TESTS FAILED"$'\n'"$(tail -n 80 <<<"$out")"$'\n'
[ -z "$failed" ] && exit 0

if [ "$(jq -r '.stop_hook_active // false' <<<"$input")" = true ]; then
  warn "Stop hook: typecheck or tests are still failing after one retry. Run: npm run typecheck && npm test"
fi

{
  echo "$failed"
  echo "Fix the cause. Do not weaken, skip or delete tests to get them green. If a test itself looks wrong, stop and ask the user."
} >&2
exit 2
