# Onboarding Checklist — Detailed Specs

## Item 1: Airbyte Sources
**Goal:** Customer has at least one ad platform connected beyond Shopify.
**How to check:** Query Airbyte API or Supabase for the customer's connected sources.
**If missing:** Draft follow-up asking customer to connect FB Ads, Google Ads, or TikTok Ads.
**Common blocker:** Customer hasn't done the OAuth for their ad accounts.
**Message template:**
```
Hey [name] — to get your full dashboard up and running, we need to connect your ad accounts.
It takes about 5 minutes. Here's how: [link to OAuth setup]
Which platforms are you running? (Facebook, Google, TikTok?)
```

---

## Item 2: orca-dbt Model Updates
**Goal:** Customer has a properly configured dbt model including:
- Timezone set correctly (e.g., `America/New_York`)
- Config tags correct for their business type
- Pacing model created (duplicate from `pacing___template`)
  - Include only ad platforms customer actually uses
- Core settings configured:
  - `revenue_calculation`: gross or net? (default: gross)
  - `order_tag_filters`: which Shopify order tags to exclude
  - `shopify_newreturn`: new vs. return customer logic

**How to update:**
```bash
# Clone fresh
GIT_SSH_COMMAND="ssh -i ~/.ssh/keiko_github -o StrictHostKeyChecking=no" \
  git clone git@github.com:ORCA-Analytics/orca-dbt.git /tmp/orca-dbt-work

# Branch
cd /tmp/orca-dbt-work
git checkout -b onboarding/[company-slug]

# Find template files
# - models/pacing___template.sql → copy to models/pacing___[company-slug].sql
# - Update all config variables for this customer

# PR — never push to main directly
```

**Always create a PR** for Nate or Francis to review before merge.

---

## Item 3: Revenue + Spend Targets
**Goal:** Annual and monthly revenue + ad spend targets captured.
**Format:** Usually delivered via Google Sheet link from customer.
**Where it goes:** Capture in Supabase (customers table or a dedicated targets table — confirm with Nate).
**If missing:**
```
Hey [name] — to set up your pacing models correctly, we need your monthly revenue and
ad spend targets. Do you have an existing Google Sheet, or should I send you a template?
```

---

## Item 4: Marketing Calendar Upload
**Goal:** Customer's marketing calendar is in Supabase `marketing_initiatives` table.
**Table schema:**
```sql
marketing_initiatives (
  id, company_id, initiative_name, start_date, end_date, 
  channel, budget, notes, created_at
)
```
**How to upload:**
```javascript
const { error } = await supabase
  .from('marketing_initiatives')
  .insert(rows.map(row => ({ ...row, company_id: companyId })))
```
**If missing:** Ask customer to share their calendar (Google Sheet, Notion table, or CSV).

---

## Item 5: Creative Tracker / Ad Naming Conventions
**Goal:** Customer's ad naming conventions are in Supabase `frameworks` tables.
**What this unlocks:** ORCA can parse campaign/ad names to segment performance by creative concept, audience type, offer, etc.
**If missing:** Ask customer to share their naming convention doc or creative tracker spreadsheet.

---

## Item 6: Slack Channel Setup
**Goal:** Customer is in a shared Slack channel `#orca-[clientname]`.
**Steps:**
1. Create channel in ORCA Slack workspace
2. Invite Nate + any CS team members
3. Invite customer contacts (get emails from customers table)
4. Send welcome message:
```
👋 Welcome to your ORCA Slack channel, [name]!
This is where we'll share your weekly performance snapshots and any
time-sensitive insights. Feel free to ask questions here anytime — we're pretty responsive.
```

---

## Item 7: Teammate Invites
**Goal:** At least 2 users from the customer's team are invited and have logged in.
**How to check:** PostHog + Supabase auth.users for the company_id.
**If stuck at 1 user:**
```
Quick one — do you have anyone else on the team who should have access to ORCA?
We find it's most useful when your media buyer and your CEO/CMO are both in.
```

---

## Completion Report Template
```markdown
## Onboarding Summary — [Company Name]
**Date:** [YYYY-MM-DD]
**Account Owner:** [Nate / CS team member]

### Status: [X]/7 items complete

| Item | Status | Notes |
|------|--------|-------|
| Airbyte sources | ✅ / ⚠️ / ❌ | [platforms connected] |
| orca-dbt models | ✅ / ⚠️ / ❌ | [PR link if pending] |
| Revenue/spend targets | ✅ / ⚠️ / ❌ | [source] |
| Marketing calendar | ✅ / ⚠️ / ❌ | |
| Creative tracker | ✅ / ⚠️ / ❌ | |
| Slack channel | ✅ / ⚠️ / ❌ | [#channel-name] |
| Teammates invited | ✅ / ⚠️ / ❌ | [count] invited |

### Follow-Ups Needed
- [Item]: [action required] → [owner] by [date]

### First Login
[Date] via PostHog — [days since install]
```
