#!/usr/bin/env sh
# Blocks work directly on main and enforces branch names like `feat/short-description`.
# Used by the pre-commit and pre-push hooks; CI and the ruleset on main are the hard gate.
set -eu

branch="$(git rev-parse --abbrev-ref HEAD)"

if [ "$branch" = "main" ]; then
  echo "✖ Do not commit or push on main. Create a branch, e.g. git switch -c feat/short-description" >&2
  exit 1
fi

if [ "${1:-}" = "--name" ]; then
  pattern='^(feat|fix|docs|chore|refactor|perf|test|build|ci|revert)/[a-z0-9][a-z0-9-]*$'
  if ! printf '%s' "$branch" | grep -Eq "$pattern"; then
    echo "✖ Branch name \"$branch\" does not match <type>/<short-description> (e.g. feat/dice-module)." >&2
    exit 1
  fi
fi
