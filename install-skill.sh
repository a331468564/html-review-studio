#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="$(cd "$(dirname "$0")" && pwd)"

install_to() {
  local target="$1"
  echo "Installing html-review-studio Skill to: $target"
  mkdir -p "$target/scripts" "$target/examples"
  cp -f "$SRC_DIR/skill/SKILL.md" "$target/SKILL.md"
  cp -f "$SRC_DIR/scripts/"* "$target/scripts/"
  if [ -d "$SRC_DIR/examples" ]; then
    cp -f "$SRC_DIR/examples/"* "$target/examples/"
  fi
}

install_to "$HOME/.agents/skills/html-review-studio"

for base in "$HOME/.gemini/config" "$HOME/.claude" "$HOME/.codex"; do
  if [ -d "$base" ]; then
    install_to "$base/skills/html-review-studio"
  fi
done

echo "Done! Start a new AI session and trigger with: 'html-review-studio' or 'pack for review'."
