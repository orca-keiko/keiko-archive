---
name: new-person-intro
description: Log a new contact when Nate introduces you to someone. Use when Nate says things like "meet [name]", "just got introduced to [name]", "log this person", "add [name] to contacts", or shares a LinkedIn profile URL unprompted. Visits their LinkedIn to extract professional context, classifies their relationship to ORCA, and saves a contact record to workspace/people/ and Notion. If no LinkedIn URL is provided, ask for it before proceeding.
---

# New Person Intro

## Workflow

### Step 1 — Gather the LinkedIn URL

If Nate did not provide a LinkedIn URL, ask:

> "Got it — what's their LinkedIn URL? I'll pull their profile and log them."

Do not proceed without it.

### Step 2 — Visit LinkedIn

Use the `browser` tool to navigate to the LinkedIn URL:
- `action=open`, then `action=snapshot` to capture the page
- Extract: full name, current title, current company, past notable roles, education, and any other professional highlights visible on the page
- LinkedIn may show a login wall — take what's visible (often the top card is enough); do not attempt to log in

### Step 3 — Classify relationships

Read `references/contact-schema.md` for the full taxonomy. Then determine:
- **Company relationship to ORCA** — what does this company represent for ORCA? (prospect, client, agency-partner, technology-partner, etc.)
- **Role relationship to ORCA** — what is this person's functional role in ORCA's world? (decision-maker, champion, end-user, influencer, etc.)

Use any context Nate provided (how they met, what they're working on, why Nate is talking to them) to inform classification.

### Step 4 — Save to workspace

Create `workspace/people/<firstname-lastname>.md` using the template in `references/contact-schema.md`.

Run: `mkdir -p /home/keiko/.openclaw/workspace/people`

### Step 5 — Save to Notion (ORCA workspace)

Load secrets: run `cd /home/keiko/.openclaw/workspace/scripts && node -e "import('../bootstrap/load-secrets.mjs')"` — wait, use this pattern instead:

```bash
cd /home/keiko/.openclaw/workspace/bootstrap && node -e "
import('./load-secrets.mjs').then(async () => {
  // your Notion API call here using process.env.NOTION_SECRET_TOKEN_ORCA
});
"
```

Search ORCA Notion for a page titled "ORCA People & Contacts":
- If found: create contact as a sub-page under it
- If not found: create "ORCA People & Contacts" first (no parent — top level), save its ID to `workspace/people/.notion-parent-id`, then create the contact sub-page

Contact Notion page content mirrors the markdown template from the schema reference.

### Step 6 — Confirm

Reply with a brief summary:

```
✅ Logged [Full Name] — [Title] at [Company]
• Company relationship: [label]
• Role relationship: [label]
• [1-line professional note]
• Saved to: workspace/people/[filename].md + Notion
```

## Key Notes

- **LinkedIn walls**: If the profile is fully gated, use what's visible in the preview (name, title, company, snippet). Note in the record that full profile was not accessible.
- **Relationship classification**: When in doubt, lean toward the most commercially relevant label. A founder at a DTC brand is almost always a `prospect` + `decision-maker` unless Nate says otherwise.
- **Context beats defaults**: Always weight any context Nate provides over what you infer from the profile alone.
- **Duplicates**: Before creating, check if `workspace/people/<name>.md` already exists. If it does, update it rather than creating a new file.

## Reference files

- `references/contact-schema.md` — field definitions, taxonomy labels, file template, Notion page setup instructions
