#!/usr/bin/env bash
# Lint, type-check and test the Python of every map that has some.
set -euo pipefail
shopt -s nullglob
for project in "$(dirname "$0")"/../maps/*/pipeline/pyproject.toml; do
  folder=$(dirname "$project")
  echo "== $folder"
  (cd "$folder" && uv sync --locked && uv run ruff check . && uv run ruff format --check . && uv run mypy . && uv run pytest)
done
