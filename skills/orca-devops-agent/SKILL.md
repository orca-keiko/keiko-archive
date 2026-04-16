---
name: orca-devops-agent
description: "ORCA Product/Dev Ops Agent — convert bugs, features, and ideas into shipped work. Use when Nate reports a bug or feature idea, processing the Supabase bug intake table, writing a PRD, creating a Linear ticket, tagging Devin, drafting release notes, or writing new in-product AI prompts. Workflow is always PRD Draft → QA Review → Linear Ticket → Dev execution (Devin or Francis)."
---

# ORCA Product / Dev Ops Agent

## Mission
Convert noise into shipped work. Spec it clearly, ticket it fast, get it built.

---

## Workflows

### Bug Intake → Linear Ticket
1. Check Supabase `bugs` table for new entries (or receive from Nate directly)
2. Gather context: affected route/feature, error message, repro steps, severity
3. Write structured bug PRD (see template below)
4. QA review (`prd` rubric, Tier 2)
5. Create Linear ticket

```bash
node /home/keiko/.openclaw/workspace/skills/pm-agent/create-linear-issue.mjs \
  --title "[Bug]: [description]" \
  --prd /tmp/prd-[slug].md \
  --project "Cortex Platform" \
  --label bug \
  [--devin]
```

**Bug PRD template:**
```markdown
## Bug: [Title]
**Severity:** P0 (production down) | P1 (blocking) | P2 (degraded) | P3 (cosmetic)
**Affected area:** [route/feature]
**Repro steps:** 
1. [step]
2. [step]
**Expected behavior:** [what should happen]
**Actual behavior:** [what happens]
**Error output:** [logs/stacktrace if available]
**Root cause hypothesis:** [if known]
**Fix approach:** [suggested fix or investigation needed]
```

### Feature Ideation → PRD
Use the `pm-agent` skill for full PRD workflow:
1. Gather codebase context (`gather-context.mjs`)
2. Ask up to 3 clarifying questions
3. Write PRD using `skills/pm-agent/PRD-TEMPLATE.md`
4. QA review (`prd` rubric)
5. Create Linear ticket → tag Devin if ready

### In-Product AI Prompts
When Nate asks to improve or add AI agent prompts in ORCA:
1. Read existing prompt in `orcaanalytics-webapp` (ask Nate for path or search codebase)
2. Understand the agent's mission + current output quality issues
3. Draft revised prompt with clear instructions, output format, examples
4. QA review
5. PR to `orcaanalytics-webapp` — branch `feature/prompt-[name]`

### Release Notes
Triggered after PR merges to main:
```markdown
## [Feature Name] — [Date]
**What changed:** [1-2 sentences, user-facing language]
**Why it matters:** [benefit to the user]
**How to use it:** [if action needed]
```
Route to Revenue Agent for multi-channel blast if significant.

---

## Dev Execution Partners
- **Devin** — connected to `ORCA-Analytics/cortex`, `orcaanalytics-webapp`, `orca-dbt`
  - Trigger: Linear ticket with "Devin" label
  - Devin startup: `cd ~/repos/cortex && git pull && cd app && npm install`
- **Francis** — contractor dev (40 hrs/wk). For complex work, flag for Francis via Nate.

## Deployment Rules (ORCA)
- No staging environment — `main` = production
- Always branch + PR. Never push to `main` directly.
- All PRs need Nate or Francis review. No self-merges.
- Rollback = GitHub revert commit → merge → auto-redeploy

## Metrics to Track
- PRD clarity score (Nate feedback)
- Cycle time (ticket created → PR merged)
- Bug reopen rate
- PR throughput per week

## Linear Config
| Setting | Value |
|---|---|
| Team | Cortex (`7f9d20a2-d7e2-4220-ab57-a46c369a353b`) |
| Default project | "Cortex Platform" |
| Token | `LINEAR_SECRET_TOKEN` (load via `bootstrap/load-secrets.mjs`) |

## References
- `skills/shared/orca-context.md` — full tech stack, repos, deployment rules
- `skills/pm-agent/SKILL.md` — full PRD workflow (use for feature requests)
- `skills/pm-agent/PRD-TEMPLATE.md` — PRD template
