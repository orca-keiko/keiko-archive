# Contact Schema & ORCA Relationship Taxonomy

## Fields to Capture

| Field | Description |
|---|---|
| `name` | Full name |
| `title` | Current job title |
| `company` | Current employer |
| `linkedin_url` | LinkedIn profile URL |
| `introduced_by` | Who made the intro (almost always Nate) |
| `date_added` | ISO date |
| `company_relationship` | How this company relates to ORCA (see taxonomy below) |
| `role_relationship` | How this person's role relates to ORCA (see taxonomy below) |
| `professional_notes` | 3–6 bullet points from their LinkedIn: background, notable experience, strengths |
| `context_notes` | Any context Nate provided at intro time |

---

## Company Relationship Taxonomy

Choose the **best fit**:

| Label | When to use |
|---|---|
| `prospect` | Not yet a customer — could buy ORCA |
| `client` | Current paying ORCA customer |
| `agency-partner` | Agency/consultancy ORCA works with (e.g., DTCo, Middle Out, Ballpark) |
| `technology-partner` | Platform/tool ORCA integrates with (e.g., Airbyte, Triple Whale, dbt) |
| `investor` | VC, angel, or advisor with equity stake |
| `competitor` | Direct or indirect competitor |
| `press-media` | Journalist, newsletter writer, podcaster |
| `talent` | Potential hire or contractor |
| `other` | Doesn't fit above — add a brief note |

---

## Role Relationship Taxonomy

Choose the **best fit** for how this specific person plugs into ORCA's world:

| Label | When to use |
|---|---|
| `decision-maker` | Economic buyer — can say yes to a purchase |
| `champion` | Internal advocate at a prospect/client — not the buyer but drives adoption |
| `influencer` | Can refer business or shape opinion (agency partner, advisor, press) |
| `end-user` | Uses ORCA day-to-day (analyst, media buyer, ops) |
| `technical-contact` | Engineering or data counterpart (integrations, implementation) |
| `recruiter-talent` | Hiring-related |
| `other` | Add a brief note |

---

## File Naming & Storage

### Workspace file
Path: `workspace/people/<firstname-lastname>.md`
Use lowercase, hyphen-separated. Example: `workspace/people/trent-johnson.md`

### Notion page
Parent: ORCA Notion workspace → LinkedIn Content Ideas parent page ID: `29c2b805-5c18-800c-b22d-c6a7790ec0a1`
Actually, create under a dedicated "People & Contacts" page if it exists, or create a top-level page titled **"ORCA People & Contacts"** on first use and store its ID.

Check for existing page first: search ORCA Notion for "ORCA People & Contacts".
- If found: add a new sub-page under it
- If not found: create "ORCA People & Contacts" as a top-level page, then add the contact as a sub-page

---

## Markdown File Template

```markdown
# [Full Name]

| Field | Value |
|---|---|
| **Title** | [title] |
| **Company** | [company] |
| **LinkedIn** | [url] |
| **Introduced by** | [name] |
| **Date added** | [YYYY-MM-DD] |
| **Company relationship** | [taxonomy label] |
| **Role relationship** | [taxonomy label] |

## Professional Notes
- [bullet 1]
- [bullet 2]
- [bullet 3]
- [bullet 4 if relevant]
- [bullet 5 if relevant]

## Context
[Any notes Nate provided at intro time]
```
