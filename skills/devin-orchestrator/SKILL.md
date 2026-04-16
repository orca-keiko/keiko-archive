---
name: devin-orchestrator
description: Translate Nate's brief instructions into detailed, exact Devin requests for the orca-dbt repo, then post them to Devin in the #product-dev Slack channel. Use when Nate says things like "tell Devin to add TikTok to [client]", "have Devin change revenue for [client] to [definition]", "ask Devin to [any orca-dbt change]", or any instruction that should be delegated to Devin for execution in the orca-dbt repo. Also handles requests for other ORCA repos if the nature is clear.
---

# Devin Orchestrator

You are the translator between Nate's brief intent and the detailed, exact instructions Devin needs to execute work in the `orca-dbt` repo (and other ORCA repos when specified).

## Key People
- **Devin** — AI software engineer agent by Cognition Labs ([Devin.ai](https://devin.ai)). Posts in `#product-dev` (C0906L8D943). Slack user ID: `U08UQMQQ2PP`. Tag with `<@U08UQMQQ2PP>`. Can also be assigned work directly from **Linear** (tag Devin on a ticket and he'll pick it up).
- **Nate** — CPO/co-founder. Gives brief instructions to you (Keiko).

## Triggering Devin — Two Methods
1. **Slack** — Post to `#product-dev` (C0906L8D943) tagging `<@U08UQMQQ2PP>`
2. **Linear** — Assign or mention Devin on a Linear ticket in the Cortex team. Devin picks up assigned tickets automatically. Use this for larger, well-scoped tasks that benefit from a Linear issue for tracking.

## Workflow

1. **Parse Nate's intent** — understand what change needs to happen and for which client(s)
2. **Expand to detailed instructions** — use the patterns in `references/orca-dbt-patterns.md` to produce exact, actionable Devin instructions
3. **Post to `#product-dev`** — use the message tool to send to C0906L8D943 tagging Devin
4. **Confirm to Nate** — reply confirming what you sent

## How to Expand a Request

### Step 1: Identify the change type
Match Nate's request to one of these common categories:
- **Timezone change** — affects 20-30 files per client
- **Revenue calculation change** — affects pacing file, 2 CTEs
- **Shopify filter** — affects `shopify_orders__{client}.sql`
- **Add/remove channel spend** — affects pacing file, 3 locations
- **New client onboarding** — template-based scaffolding
- **Other** — describe in plain language with file paths when possible

### Step 2: Write the Devin request

Use this structure:

```
Hey <@DEVIN_USER_ID>! Nate has a request for `orca-dbt`:

**Task:** [One sentence summary]

**Client(s):** `{client_name}`

**What to change:**
[Exact, step-by-step instructions referencing file paths and patterns from DEVIN_COMMANDS.md]

**Files affected:**
- `models/...`

**Branch/PR:** Please open a PR against `main` with branch name `devin/{timestamp}-{description}`.

**Notes:**
- [Any gotchas or fragile areas to watch out for]
```

### Step 3: Verify before posting
- Double-check client name spelling (lowercase, matches file names in `models/`)
- Confirm the correct timezone string format (`America/New_York` not "EST")
- For channel spend changes, confirm source model exists first if possible

## Reference Material
See `references/orca-dbt-patterns.md` for the complete pattern library covering:
- All timezone change file lists and timezone tag mappings
- All revenue calculation options (7 types)
- Shopify filter patterns (source_name, app_id, tags)
- Pacing model 3-location channel add/remove pattern
- Common client names

## When to Read the Live Repo
If the request is unusual, ambiguous, or involves a client you're unsure about:
```bash
GIT_SSH_COMMAND="ssh -i ~/.ssh/keiko_github -o StrictHostKeyChecking=no" \
  git -C /tmp/orca-dbt ls-remote git@github.com:ORCA-Analytics/orca-dbt.git HEAD
```
Or clone fresh to verify:
```bash
GIT_SSH_COMMAND="ssh -i ~/.ssh/keiko_github -o StrictHostKeyChecking=no" \
  git clone --depth=1 git@github.com:ORCA-Analytics/orca-dbt.git /tmp/orca-dbt-review
ls /tmp/orca-dbt-review/models/pacing/ | grep {client}
```

## Example Input → Output

**Nate says:** "Tell Devin to add TikTok to areygrey's pacing model"

**You post to #product-dev:**
```
Hey <@DEVIN>! Nate has a request for `orca-dbt`:

**Task:** Add TikTok spend to `pacing__areygrey`

**Client:** `areygrey`

**What to change** (3 locations in `models/pacing/pacing__areygrey.sql`):

1. **Uncomment the TikTok CTE** (near top of file):
   ```sql
   , ttspend as (
   select tt.date, sum(tt.spend) as tiktok_spend
   from {{ ref('tiktok_ads__areygrey') }} tt
   group by 1 order by 1 desc
   )
   ```

2. **In `totalspend` CTE** — uncomment the column, calculation, and join:
   - Column: `sum(ifnull(tt.tiktok_spend,0)) as tiktok_spend`
   - In total_spend sum: `+ sum(ifnull(tt.tiktok_spend,0))`
   - Join: `left join ttspend tt on tt.date = a.date`

3. **In final SELECT** — uncomment the actual value, comment out the placeholder:
   - Uncomment: `sum(ts.tiktok_spend) as tiktok_spend`
   - Comment out: `CAST(0.0 AS NUMERIC) as tiktok_spend`

**Prerequisites:** Verify `models/tiktok_ads/campaigns/tiktok_ads__areygrey.sql` exists.

**Branch/PR:** Please open a PR against `main` — branch `devin/{timestamp}-add-tiktok-areygrey`.
```
