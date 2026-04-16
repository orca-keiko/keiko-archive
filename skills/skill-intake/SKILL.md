---
name: skill-intake
description: Safe ClawHub skill discovery and installation with a security audit gate. Use when searching for, reviewing, or installing skills from ClawHub — especially when Nate says things like "find a skill for X", "install this skill", "check this skill before installing", or "audit a skill". Never installs to workspace without explicit approval. Workflow is always: search → inspect → temp install + audit → install only if approved.
---

# Skill Intake

Safe gate for discovering and installing ClawHub skills: search → inspect → audit in temp → install only after explicit approval.

## Prerequisites

- `npx clawhub` available (no global install needed)
- Workspace at: `~/.openclaw/workspace`
- Scripts in skill dir: `scripts/skill_audit.sh` and `scripts/clawhub_review_install.sh`

## Workflow

### 1. Discover

```bash
npx clawhub search "<topic>"
```

Returns ranked candidates. Pick slug(s) from results.

### 2. Inspect metadata (optional)

```bash
npx clawhub inspect <slug> --no-input
```

Quick trust check: owner, version, summary — before downloading anything.

### 3. Temp install + audit (safe gate)

```bash
~/.openclaw/workspace/skills/skill-intake/scripts/clawhub_review_install.sh <slug>
```

- Installs to a temp dir (never touches workspace)
- Runs `skill_audit.sh` — file inventory, SKILL.md check, suspicious pattern scan
- Presents audit output for review
- **Does NOT install to workspace**

### 4. Install after approval

Only after you've reviewed the audit and confirmed it's safe:

```bash
~/.openclaw/workspace/skills/skill-intake/scripts/clawhub_review_install.sh <slug> --install
```

Copies audited skill into `~/.openclaw/workspace/skills/<skill-folder>`.

### 5. Verify OpenClaw sees it

```bash
openclaw skills info <skill-name>
openclaw skills check
openclaw skills list
```

Note: skill `name` (from SKILL.md frontmatter) may differ from the ClawHub slug.

## Safety Policy

- Never install from ClawHub without explicit user approval.
- Always run temp install + audit first — no exceptions.
- If the audit surfaces red flags (curl | sh, eval, base64 decode-and-exec, outbound network calls, secret exfiltration patterns), escalate to Nate before proceeding.
- Never store secrets in skill files.

## Quick Reference

```bash
# Search
npx clawhub search "<topic>"

# Inspect metadata only
npx clawhub inspect <slug> --no-input

# Audit only (no workspace install)
./scripts/clawhub_review_install.sh <slug>

# Audit + install to workspace
./scripts/clawhub_review_install.sh <slug> --install

# Verify
openclaw skills check
openclaw skills info <name>
openclaw skills list
```

## Script Details

- **`scripts/skill_audit.sh <skill-dir>`** — Audits a skill directory: file inventory, SKILL.md presence/preview, suspicious pattern scan (curl|bash, eval, exec, base64, wget|sh, etc.), risk summary.
- **`scripts/clawhub_review_install.sh <slug> [--install]`** — Full pipeline: temp install → audit → optional workspace promotion.
