# PM Agent Skill

**Purpose:** Take a product feature request from Nate → write a full PRD → create a Linear issue in the Cortex team → optionally tag Devin.

**Trigger phrases:**
- "write a PRD for [feature]"
- "create a Linear issue for [feature]"  
- "add [feature] to Linear"
- "PM agent: [feature]"

---

## How to Run This Skill

### Step 1 — Gather context (optional but recommended for complex features)

```bash
node /home/keiko/.openclaw/workspace/skills/pm-agent/gather-context.mjs thenatechambers/cortex > /tmp/cortex-context.md
```

Read the output to understand the relevant parts of the codebase before writing the PRD.

### Step 2 — Ask clarifying questions (max 3)

Before writing, ask Nate up to 3 targeted questions if critical info is missing. Skip if the request is clear enough to infer. Good questions to ask:
- Who is the primary user of this feature? (e.g., admin vs. agent operator vs. end user)
- Are there specific constraints or dependencies to know about?
- Is there an existing design/mockup, or should implementation drive UX?

### Step 3 — Write the PRD

Use `PRD-TEMPLATE.md` as the base structure. Fill it in based on:
1. The feature request
2. Codebase context (from Step 1)
3. Clarifying answers (from Step 2)

Quality bar: Devin (an AI engineer) must be able to read this PRD and implement it **without asking questions**. If you'd write "TBD" anywhere, that's an open question — move it to the Open Questions section and flag it.

Key rules:
- Be **specific** — no vague language ("should probably", "maybe", "we'll figure out later")
- Every acceptance criterion must be **testable** by a QA pass
- Include **exact file paths** in the Relevant Codebase section — not just "the auth module"
- Scope must be **explicit** — what's in v1, what's explicitly deferred

### Step 4 — Create the Linear issue

Save the PRD to a temp file, then run:

```bash
node /home/keiko/.openclaw/workspace/skills/pm-agent/create-linear-issue.mjs \
  --title "[Feature Name]" \
  --prd /tmp/prd-[feature-slug].md \
  --project "Cortex Platform" \
  --label feature \
  [--devin]   # add if this is ready for Devin to pick up
```

The script outputs a JSON object with the issue URL. Share the URL with Nate.

### Step 5 — Report back

Reply to Nate with:
1. Link to the Linear issue
2. Any open questions that need his input before Devin can start
3. Whether Devin was tagged

---

## Linear Config

| Setting | Value |
|---|---|
| Team | Cortex (`7f9d20a2-d7e2-4220-ab57-a46c369a353b`) |
| Default project | "Cortex Platform" (create if needed) |
| Default state | Todo |
| Default label | Feature |
| Devin label | "Devin" (tag when ready for implementation) |
| Token | `LINEAR_SECRET_TOKEN` (load via `bootstrap/load-secrets.mjs`) |

### Priority scale
- 1 = Urgent (blocking, needs immediate attention)
- 2 = High (important for current sprint)
- 3 = Medium (normal backlog — **default**)
- 4 = Low (nice to have)

---

## Devin Handoff Notes

Devin is NOT yet connected to `thenatechambers/cortex` (as of 2026-02-25 — Nate is adding it).

Once Devin is connected:
- Creating a Linear issue with the "Devin" label will auto-trigger Devin
- Devin will review the PRD, post a proposal, and create a PR
- Nate approves the proposal → Devin implements

Until then: tag with `--devin` for tracking, and Nate will manually assign to Devin once repo access is set up.

---

## Scripts Reference

| Script | Purpose |
|---|---|
| `gather-context.mjs` | Fetch codebase structure + key files from GitHub |
| `create-linear-issue.mjs` | Create Linear issue with PRD content |
| `PRD-TEMPLATE.md` | Template to follow when writing PRDs |

---

## Example Full Run

Nate says: *"I want users to be able to invite teammates during the Cortex onboarding flow"*

1. Run `gather-context.mjs` targeting `app/onboarding`, `app/api`
2. Ask: "Should invitees get agent access immediately, or do they set it up separately?"
3. Write PRD using the template — include the DB schema for `invites`, the API endpoint, the UI flow
4. Save to `/tmp/prd-teammate-invite.md`
5. Run `create-linear-issue.mjs --title "Teammate invites during onboarding" --prd /tmp/prd-teammate-invite.md --project "Cortex Platform" --label feature --devin`
6. Reply to Nate: "Done — [COR-42](https://linear.app/...). One open question before Devin starts: [question]"
