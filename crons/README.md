# ORCA Cron Jobs — Documentation & Operations Guide

> **Last updated:** 2026-03-01 by Keiko  
> **Purpose:** Single source of truth for all automated cron jobs. If it's not here, it doesn't exist.

---

## Quick Status

| Job | Schedule | Last Run | Status | Next Run |
|-----|----------|----------|--------|----------|
| `cortex-daily-content` | 4:00 PM PT daily | — | ✅ Active | Today 4pm PT |
| `linkedin-ideas-nightly` | 11:00 PM CT daily | 8h ago | ✅ Active | Tonight 11pm CT |
| `email-poll-30min` | Every 30 min | 18m ago | ✅ Active | — |
| `nightly-business-advisory` | 1:00 AM CT daily | — | ✅ Active | Tonight 1am CT |
| `nightly-security-council` | 1:30 AM CT daily | — | ✅ Active | Tonight 1:30am CT |

*Check live status: `openclaw cron list --json | jq '.jobs[] | {name, state}'`*

---

## Job Catalog

### 1. `cortex-daily-content`
**What it does:** Runs the cortex-research skill to sweep X/Twitter, Reddit, Hacker News for OpenClaw skill ideas and content angles. Then runs cortex-blog-writer to draft the day's blog post.

**Schedule:** 4:00 PM PT daily  
**Runtime:** ~5-10 minutes  
**Output:** Research log + blog post draft + Slack notification  
**Delivery:** Slack announce to #nate-keiko  
**Troubleshooting:**
- If fails with "target missing" → Delivery config mismatch (mode vs channel)
- Check logs: `openclaw cron logs cortex-daily-content --limit 50`
- Recreate if needed: `openclaw cron delete cortex-daily-content` then recreate with `--announce --channel slack`

---

### 2. `linkedin-ideas-nightly`
**What it does:** Generates LinkedIn content ideas from Nate's Granola meeting notes. Fetches yesterday's meetings, extracts themes, generates 3-5 post ideas, saves to Notion.

**Schedule:** 11:00 PM CT daily  
**Runtime:** ~30 seconds  
**Output:** Notion page with post ideas + Slack notification  
**Delivery:** Silent (posts via message tool if content found)  
**Expected behavior when no meetings:** Exits with `NO_REPLY` (not an error)  
**Troubleshooting:**
- No output on weekends = expected (no meetings)
- Check Granola notes exist for prior day
- Check Notion token is valid: `workspace/scripts/generate-linkedin-ideas.mjs --dry-run`

---

### 3. `email-poll-30min`
**What it does:** Polls keiko@goorca.ai inbox every 30 min for unread emails. Filters out automated noise, surfaces relevant messages to Nate.

**Schedule:** Every 30 minutes  
**Runtime:** ~20 seconds  
**Output:** Slack notification (if relevant) or `NO_REPLY`  
**Delivery:** None (posts directly via message tool)  
**Troubleshooting:**
- Uses `gog gmail search` — ensure gog auth is valid
- Filters: ignores GitHub CI, calendar invites, marketing emails

---

### 4. `nightly-business-advisory`
**What it does:** 8 AI specialist advisors review email, GitHub, Linear, Cortex data. Sonnet synthesizes council debate to Slack.

**Schedule:** 1:00 AM CT daily  
**Runtime:** ~2-3 minutes  
**Output:** Slack post with advisory summary  
**Delivery:** Slack announce  

---

### 5. `nightly-security-council`
**What it does:** 4 AI security experts (offensive/defensive/privacy/realism) review codebase/commits/logs. Sonnet synthesizes findings.

**Schedule:** 1:30 AM CT daily  
**Runtime:** ~2-3 minutes  
**Output:** Slack post with security assessment  
**Delivery:** Slack announce  

---

## Operations Playbook

### Checking Job Health

```bash
# List all jobs with status
openclaw cron list --json

# Check specific job logs
openclaw cron logs <job-name> --limit 50

# View our health check report
node /home/keiko/.openclaw/workspace/crons/health-check.mjs
```

### Common Issues & Fixes

| Symptom | Cause | Fix |
|---------|-------|-----|
| "target missing" error | Delivery mode mismatch | Delete & recreate with proper `--announce` or `--channel` flags |
| Silent failures (no Slack post) | `mode: "none"` with channel config | Validate with `crons/validate-config.mjs` |
| Job running but no output | Script exits `NO_REPLY` (no work) | Check if source data exists (Granola, emails, etc.) |
| Consecutive errors | API token expired, dependency broken | Check logs, rotate credentials, restart job |

### Restarting a Job

```bash
# Get job ID
openclaw cron list --json | jq '.jobs[] | select(.name == "JOB_NAME") | .id'

# Delete and recreate (example: cortex-daily-content)
openclaw cron delete cortex-daily-content
openclaw cron create cortex-daily-content \
  --cron "0 16 * * *" \
  --tz America/Los_Angeles \
  --message "[payload here]" \
  --timeout 600 \
  --announce --channel slack
```

### Testing Jobs (Dry Run)

```bash
# Validate config without running
node /home/keiko/.openclaw/workspace/crons/validate-config.mjs --job cortex-daily-content

# Run job once immediately for testing (doesn't reschedule)
openclaw cron run cortex-daily-content --now

# Test with limited scope
node /home/keiko/.openclaw/workspace/scripts/generate-linkedin-ideas.mjs --dry-run
```

---

## Architecture

### Delivery Modes Explained

| Mode | Behavior | Use When |
|------|----------|----------|
| `announce` | Post result to Slack channel | Job produces output to share |
| `none` | No automatic delivery | Job handles its own posting via message tool |
| `reply` | Reply to triggering message | Interactive sessions only |

**⚠️ Never set `mode: "none"` with `channel` configured — this causes "target missing" errors.**

### File Locations

- **Cron definitions:** Managed by OpenClaw daemon (`~/.openclaw/cron/`)
- **This documentation:** `workspace/crons/README.md`
- **Health check:** `workspace/crons/health-check.mjs`
- **Failure watcher:** `workspace/crons/watcher.mjs`
- **Config validator:** `workspace/crons/validate-config.mjs`
- **Execution logs:** `openclaw cron logs <job> --limit N`
- **Output persistence:** `workspace/crons/run-log.jsonl`

---

## Alerting & Monitoring

### Automatic Alerts

The watcher cron (`cron-health-watcher`) runs every hour and alerts #nate-keiko if:
- Any job has 3+ consecutive errors
- Any job hasn't run in 2x its expected interval
- Any job's last run status is "error"

### Manual Health Check

Run the health check anytime:
```bash
node /home/keiko/.openclaw/workspace/crons/health-check.mjs
```

---

## Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-03-01 | Created documentation + health check + watcher + validator | Keiko |
| 2026-03-01 | Fixed `cortex-daily-content` delivery config | Keiko |
| 2026-02-28 | Added `linkedin-ideas-nightly` | Keiko |
| 2026-02-28 | Added `nightly-business-advisory` | Keiko |
| 2026-02-28 | Added `nightly-security-council` | Keiko |

---

## TODO / Future Improvements

- [ ] Add Grafana dashboard for visual cron health
- [ ] Add PagerDuty integration for critical failures
- [ ] Add job dependency chains (e.g., research → blog writer)
- [ ] Add automatic retry with exponential backoff
