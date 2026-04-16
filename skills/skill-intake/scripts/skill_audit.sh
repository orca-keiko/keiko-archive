#!/usr/bin/env bash
# skill_audit.sh — Audit a local skill directory for safety signals
# Usage: skill_audit.sh <skill-dir>
set -euo pipefail

SKILL_DIR="${1:-}"
if [[ -z "$SKILL_DIR" || ! -d "$SKILL_DIR" ]]; then
  echo "Usage: skill_audit.sh <skill-dir>" >&2
  exit 1
fi

SKILL_DIR="$(realpath "$SKILL_DIR")"
SKILL_NAME="$(basename "$SKILL_DIR")"
RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
BOLD='\033[1m'
RESET='\033[0m'

echo -e "\n${BOLD}════════════════════════════════════════${RESET}"
echo -e "${BOLD}  SKILL AUDIT: ${CYAN}${SKILL_NAME}${RESET}"
echo -e "${BOLD}════════════════════════════════════════${RESET}"

# ─── 1. File Inventory ────────────────────────────────────────────────────────
echo -e "\n${BOLD}[1] File Inventory${RESET}"
find "$SKILL_DIR" -type f | sort | while read -r f; do
  rel="${f#$SKILL_DIR/}"
  size=$(wc -c < "$f" | tr -d ' ')
  echo "  ${rel}  (${size} bytes)"
done

total_files=$(find "$SKILL_DIR" -type f | wc -l | tr -d ' ')
echo "  ─── Total: ${total_files} file(s)"

# ─── 2. SKILL.md Check ───────────────────────────────────────────────────────
echo -e "\n${BOLD}[2] SKILL.md${RESET}"
SKILL_MD="$SKILL_DIR/SKILL.md"
if [[ -f "$SKILL_MD" ]]; then
  echo -e "  ${GREEN}✓ SKILL.md found${RESET}"
  echo -e "  ${BOLD}--- First 30 lines ---${RESET}"
  head -30 "$SKILL_MD" | sed 's/^/  /'
else
  echo -e "  ${RED}✗ SKILL.md MISSING${RESET}"
fi

# ─── 3. Suspicious Pattern Scan ──────────────────────────────────────────────
echo -e "\n${BOLD}[3] Suspicious Pattern Scan${RESET}"

FLAGS=()

# --- Script-file only checks: pipe-to-shell execution (high FP risk in docs) ---
SCRIPT_FILES=$(find "$SKILL_DIR" -type f \( \
  -name "*.sh" -o -name "*.bash" -o -name "*.py" -o \
  -name "*.js" -o -name "*.mjs" -o -name "*.ts" \) | sort)

SCRIPT_PATTERNS=(
  "curl[[:space:]].*[|][[:space:]]*(bash|sh)"
  "wget[[:space:]].*[|][[:space:]]*(bash|sh)"
  "curl[[:space:]].*[|][[:space:]]*python"
  "eval[[:space:]]*\`"
  'eval[[:space:]]*\$\('
  "base64.*(-d|--decode).*[|].*(sh|bash|python)"
  "python[[:space:]]+(-c|--command).*exec"
  "python[[:space:]]+(-c|--command).*eval"
  "openssl.*enc.*-d.*[|]"
  "mkfifo.*\/tmp"
  "nc[[:space:]]+-e"
  "ncat.*-e"
  "\/dev\/tcp\/"
  "ssh.*-R.*localhost"
)

for pattern in "${SCRIPT_PATTERNS[@]}"; do
  if [[ -n "$SCRIPT_FILES" ]]; then
    matches=$(echo "$SCRIPT_FILES" | xargs grep -Elim1 "$pattern" 2>/dev/null || true)
    if [[ -n "$matches" ]]; then
      FLAGS+=("[SCRIPT] $pattern → $matches")
    fi
  fi
done

# --- All-file checks: always suspicious regardless of file type ---
ALL_FILE_PATTERNS=(
  "rm[[:space:]]+-rf[[:space:]]+/"
  "chmod[[:space:]]+(777|\+x).*\/tmp"
  "exec.*rm[[:space:]]"
)

ALL_FILES=$(find "$SKILL_DIR" -type f | sort)

for pattern in "${ALL_FILE_PATTERNS[@]}"; do
  matches=$(echo "$ALL_FILES" | xargs grep -Elim1 -- "$pattern" 2>/dev/null || true)
  if [[ -n "$matches" ]]; then
    FLAGS+=("[ALL] $pattern → $matches")
  fi
done

# --- Credential/secret exposure check (all files) ---
SECRET_PATTERNS=(
  "(GITHUB_TOKEN|SUPABASE_KEY|API_KEY|SECRET_KEY|PRIVATE_KEY|PASSWORD)[[:space:]]*=[[:space:]]*['\"][^'\"]{8,}"
)
for pattern in "${SECRET_PATTERNS[@]}"; do
  matches=$(echo "$ALL_FILES" | xargs grep -Elim1 -- "$pattern" 2>/dev/null || true)
  if [[ -n "$matches" ]]; then
    FLAGS+=("[CREDS] $pattern → $matches")
  fi
done

if [[ ${#FLAGS[@]} -eq 0 ]]; then
  echo -e "  ${GREEN}✓ No suspicious patterns detected${RESET}"
else
  echo -e "  ${RED}⚠  SUSPICIOUS PATTERNS FOUND:${RESET}"
  for flag in "${FLAGS[@]}"; do
    echo -e "  ${RED}  ✗ ${flag}${RESET}"
  done
fi

# ─── 4. Executable Files ─────────────────────────────────────────────────────
echo -e "\n${BOLD}[4] Executable Files${RESET}"
exec_files=$(find "$SKILL_DIR" -type f -perm /111 | sort)
if [[ -z "$exec_files" ]]; then
  echo "  (none)"
else
  echo "$exec_files" | while read -r f; do
    rel="${f#$SKILL_DIR/}"
    echo -e "  ${YELLOW}⚡ ${rel}${RESET}"
  done
fi

# ─── 5. Symlinks ─────────────────────────────────────────────────────────────
echo -e "\n${BOLD}[5] Symlinks${RESET}"
symlinks=$(find "$SKILL_DIR" -type l | sort)
if [[ -z "$symlinks" ]]; then
  echo -e "  ${GREEN}✓ No symlinks${RESET}"
else
  echo -e "  ${RED}⚠  SYMLINKS DETECTED (security risk):${RESET}"
  echo "$symlinks" | while read -r s; do
    rel="${s#$SKILL_DIR/}"
    target=$(readlink "$s")
    echo -e "  ${RED}  ✗ ${rel} → ${target}${RESET}"
  done
fi

# ─── 6. Risk Summary ─────────────────────────────────────────────────────────
echo -e "\n${BOLD}[6] Risk Summary${RESET}"
risk_score=0
[[ ${#FLAGS[@]} -gt 0 ]] && risk_score=$((risk_score + ${#FLAGS[@]} * 3))
[[ -n "$symlinks" ]] && risk_score=$((risk_score + 5))

if [[ $risk_score -eq 0 ]]; then
  echo -e "  ${GREEN}✓ LOW RISK — no red flags detected${RESET}"
elif [[ $risk_score -le 5 ]]; then
  echo -e "  ${YELLOW}⚠  MEDIUM RISK — review flagged items before installing${RESET}"
else
  echo -e "  ${RED}✗ HIGH RISK — do NOT install without explicit human approval${RESET}"
fi

echo -e "\n${BOLD}════════════════════════════════════════${RESET}\n"
