#!/usr/bin/env bash
# clawhub_review_install.sh — Temp install + audit a ClawHub skill, then optionally promote to workspace
# Usage: clawhub_review_install.sh <slug> [--install]
#   <slug>       ClawHub skill slug (e.g. data-visualization-2)
#   --install    After a clean audit, copy skill into workspace/skills/
set -euo pipefail

SLUG="${1:-}"
DO_INSTALL=false
WORKSPACE="${CLAWHUB_WORKDIR:-$HOME/.openclaw/workspace}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
AUDIT_SCRIPT="$SCRIPT_DIR/skill_audit.sh"

# Parse args
shift || true
for arg in "$@"; do
  case "$arg" in
    --install) DO_INSTALL=true ;;
    *) echo "Unknown option: $arg" >&2; exit 1 ;;
  esac
done

if [[ -z "$SLUG" ]]; then
  echo "Usage: clawhub_review_install.sh <slug> [--install]" >&2
  exit 1
fi

if [[ ! -x "$AUDIT_SCRIPT" ]]; then
  chmod +x "$AUDIT_SCRIPT"
fi

echo ""
echo "╔══════════════════════════════════════════╗"
echo "  CLAWHUB REVIEW-INSTALL: $SLUG"
echo "╚══════════════════════════════════════════╝"
echo ""

# ─── 1. Create temp directory ─────────────────────────────────────────────────
TMPDIR_BASE=$(mktemp -d)
trap 'echo ""; echo "Cleaning up temp dir: $TMPDIR_BASE"; rm -rf "$TMPDIR_BASE"' EXIT

echo "[1/4] Temp dir: $TMPDIR_BASE"
mkdir -p "$TMPDIR_BASE/skills"

# ─── 2. Install skill to temp dir ─────────────────────────────────────────────
echo "[2/4] Installing $SLUG to temp dir (not workspace)..."
if ! npx --yes clawhub --workdir "$TMPDIR_BASE" --dir skills --no-input install "$SLUG" 2>&1; then
  echo "✗ clawhub install failed. Check the slug and try again." >&2
  exit 1
fi

# Find the installed skill folder
SKILL_FOLDER=$(find "$TMPDIR_BASE/skills" -mindepth 1 -maxdepth 1 -type d | head -1)
if [[ -z "$SKILL_FOLDER" ]]; then
  echo "✗ No skill folder found after install. Aborting." >&2
  exit 1
fi

echo "   Installed to: $SKILL_FOLDER"

# ─── 3. Run audit ─────────────────────────────────────────────────────────────
echo "[3/4] Running security audit..."
"$AUDIT_SCRIPT" "$SKILL_FOLDER"

# Check risk summary for HIGH RISK
audit_output=$("$AUDIT_SCRIPT" "$SKILL_FOLDER" 2>&1)
if echo "$audit_output" | grep -q "HIGH RISK"; then
  echo "⚠️  HIGH RISK detected. Aborting install." >&2
  echo "    Review the audit output above. Pass --install only after explicit human approval." >&2
  exit 2
fi

# ─── 4. Optionally promote to workspace ───────────────────────────────────────
if [[ "$DO_INSTALL" == "true" ]]; then
  echo "[4/4] Promoting to workspace..."
  DEST_DIR="$WORKSPACE/skills/$(basename "$SKILL_FOLDER")"

  if [[ -d "$DEST_DIR" ]]; then
    echo "   ⚠️  Skill already exists at $DEST_DIR — overwriting."
    rm -rf "$DEST_DIR"
  fi

  cp -r "$SKILL_FOLDER" "$DEST_DIR"
  echo "   ✓ Installed to: $DEST_DIR"
  echo ""
  echo "Next steps:"
  echo "  openclaw skills info $(basename "$DEST_DIR")"
  echo "  openclaw skills check"
else
  echo "[4/4] Skipped workspace install (no --install flag)."
  echo ""
  echo "Audit complete. If output looks good, run with --install to promote:"
  echo "  $0 $SLUG --install"
fi
