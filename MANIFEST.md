# Keiko Archive — Complete Manifest

> Last updated: 2026-04-16
> This document lists every workflow, skill, script, and component in the Keiko system.

---

## 🔄 Active Cron Jobs (7)

| # | Job Name | Schedule | Purpose | Status | Created |
|---|----------|----------|---------|--------|---------|
| 1 | `cortex-daily-content` | 4:00 PM PT daily | Research sweep (HN/Reddit/X) + blog post generation | ✅ Active | 2026-03-01 |
| 2 | `linkedin-ideas-nightly` | 11:00 PM CT daily | LinkedIn content from Granola meeting notes | ✅ Active | 2026-02-28 |
| 3 | `email-poll-30min` | Every 30 min | Gmail inbox monitoring for important messages | ✅ Active | 2026-02-28 |
| 4 | `cron-health-watcher` | Hourly | Monitor cron jobs for failures, alert Slack | ✅ Active | 2026-03-01 |
| 5 | `daily-action-reconcile` | 10:00 PM CT daily | Reconcile action items, flag stale blockers | ✅ Active | 2026-03-02 |
| 6 | `nightly-security-council` | 1:30 AM CT daily | 4 AI experts review security → Sonnet → Slack | ⏸️ Disabled | 2026-02-28 |
| 7 | `nightly-business-advisory` | 2:00 AM CT daily | 8 AI advisors review business → Sonnet → Slack | ⏸️ Disabled | 2026-02-28 |

### Cron Job Details

#### 1. cortex-daily-content
- **Runtime:** ~5-10 minutes
- **Output:** Research log + blog draft + Slack notification
- **Location:** `scripts/cortex-research.mjs` + `skills/cortex-research/`
- **Dependencies:** Tavily API, Reddit (limited), Hacker News

#### 2. linkedin-ideas-nightly
- **Runtime:** ~30 seconds
- **Output:** Notion page with 3-5 post ideas
- **Location:** `scripts/generate-linkedin-ideas.mjs`
- **Dependencies:** Granola (Notion), Nate's writing system

#### 3. email-poll-30min
- **Runtime:** ~20 seconds
- **Output:** Slack notification (if relevant emails found)
- **Location:** Inline cron task using `gog gmail`
- **Dependencies:** gog (Google Workspace CLI)

#### 4. cron-health-watcher
- **Runtime:** ~10 seconds
- **Output:** Slack alert (if issues detected)
- **Location:** `crons/watcher.mjs`
- **Monitors:** All other cron jobs for consecutive failures

#### 5. daily-action-reconcile
- **Runtime:** ~30 seconds
- **Output:** Updates action item tracking
- **Location:** `scripts/daily-reconcile.js`
- **Purpose:** Keep MEMORY.md and active projects in sync

#### 6. nightly-security-council (DISABLED)
- **Runtime:** ~2-3 minutes
- **Output:** Security assessment in Slack
- **Location:** `scripts/security-council.mjs`
- **Disabled reason:** Token burn vs value tradeoff

#### 7. nightly-business-advisory (DISABLED)
- **Runtime:** ~2-3 minutes  
- **Output:** Business advisory summary in Slack
- **Location:** `scripts/business-advisory.mjs`
- **Disabled reason:** Token burn vs value tradeoff

---

## 💓 Heartbeats

| Status | File | Purpose |
|--------|------|---------|
| ⏸️ None Active | `HEARTBEAT.md` | Currently empty — gateway polls but skips all checks |

**Note:** Heartbeats were previously used for email/calendar/weather checks but have been migrated to cron jobs for better reliability.

---

## 🛠️ Skills (20+)

### ORCA Agent Suite (6 skills)

| # | Skill | Purpose | Location | Created |
|---|-------|---------|----------|---------|
| 1 | `orca-cos` | Chief of Staff — daily brief, task routing, meeting intelligence | `skills/orca-cos/` | 2026-02-26 |
| 2 | `orca-revenue-agent` | Revenue & growth — outbound sequences, LinkedIn content, follow-ups | `skills/orca-revenue-agent/` | 2026-02-26 |
| 3 | `orca-cs-agent` | Customer Success — weekly check-ins, reactivation, churn risk | `skills/orca-cs-agent/` | 2026-02-26 |
| 4 | `orca-onboarding-agent` | Onboarding — Shopify install → configured → first value | `skills/orca-onboarding-agent/` | 2026-02-26 |
| 5 | `orca-devops-agent` | DevOps — bug intake → PRD → Linear → Devin | `skills/orca-devops-agent/` | 2026-02-26 |
| 6 | `orca-qa-agent` | QA Gate — quality review for all customer-facing output | `skills/orca-qa-agent/` | 2026-02-26 |

### Cortex Content Engine (3 skills)

| # | Skill | Purpose | Location | Created |
|---|-------|---------|----------|---------|
| 7 | `cortex-research` | Daily research sweep — HN, Reddit, X/Twitter, YouTube | `skills/cortex-research/` | 2026-02-28 |
| 8 | `cortex-blog-writer` | Blog post generation with free skill publishing | `skills/cortex-blog-writer/` | 2026-02-28 |
| 9 | `cortex-copywriter` | Copywriting & content optimization | `skills/cortex-copywriter/` | 2026-02-28 |

### Dev & Automation (4 skills)

| # | Skill | Purpose | Location | Created |
|---|-------|---------|----------|---------|
| 10 | `devin-orchestrator` | Translate Nate's brief instructions → Devin requests | `skills/devin-orchestrator/` | 2026-02-28 |
| 11 | `github-auto-maintain` | Multi-agent GitHub repo maintenance | `skills/github-auto-maintain/` | 2026-03-09 |
| 12 | `pm-agent` | Feature request → PRD → Linear issue → Devin | `skills/pm-agent/` | 2026-02-25 |
| 13 | `skill-intake` | Safe skill discovery & audit from ClawHub | `skills/skill-intake/` | 2026-02-28 |

### Memory & Intelligence (4 skills)

| # | Skill | Purpose | Location | Created |
|---|-------|---------|----------|---------|
| 14 | `proactive-agent` | Proactive patterns — WAL protocol, working buffer, autonomous crons | `skills/proactive-agent/` | 2026-02-28 |
| 15 | `self-improving-agent` | Capture learnings, errors, corrections → continuous improvement | `skills/self-improving-agent/` | 2026-02-28 |
| 16 | `smart-notify` | Intelligent notification filtering & routing | `skills/smart-notify/` | 2026-03-04 |
| 17 | `new-person-intro` | Log new contacts from LinkedIn intros | `skills/new-person-intro/` | 2026-02-27 |

### Utilities (4 skills)

| # | Skill | Purpose | Location | Created |
|---|-------|---------|----------|---------|
| 18 | `data-visualization` | Chart selection, color theory, annotation best practices | `skills/data-visualization-2/` | 2026-02-28 |
| 19 | `x-tweet-fetcher` | Fetch X/Twitter content without login/API | `skills/x-tweet-fetcher/` | 2026-02-28 |
| 20 | `youtube-watcher` | YouTube transcript extraction | `skills/youtube-watcher/` | 2026-02-28 |
| 21 | `veteran-dev-onboarding` | Senior developer AI pairing (50-80yo) | `skills/veteran-dev-onboarding/` | 2026-03-15 |

---

## 📜 Scripts (15+)

| # | Script | Purpose | Location | Type |
|---|--------|---------|----------|------|
| 1 | `generate-linkedin-ideas.mjs` | Granola → LinkedIn content pipeline | `scripts/` | Content |
| 2 | `fetch-granola-actions.mjs` | Extract action items from meeting notes | `scripts/` | Productivity |
| 3 | `security-council.mjs` | 4-expert security review | `scripts/` | Security |
| 4 | `business-advisory.mjs` | 8-expert business review | `scripts/` | Advisory |
| 5 | `cron-health-monitor.js` | Cron monitoring/alerting | `scripts/` | Operations |
| 6 | `daily-reconcile.js` | Action item reconciliation | `scripts/` | Productivity |
| 7 | `cortex-research.mjs` | Research engine (HN/Reddit) | `scripts/` | Research |
| 8 | `cortex-research-run.mjs` | Wrapper to run research skill | `scripts/` | Research |
| 9 | `create-notion-doc.js` | Create Notion documents programmatically | `scripts/` | Integration |
| 10 | `notion-create-contacts.mjs` | Sync contacts to Notion | `scripts/` | Integration |
| 11 | `update-linear.mjs` | Update Linear issues from scripts | `scripts/` | Integration |
| 12 | `import-lennys-transcripts.mjs` | Import Lenny's Podcast transcripts | `scripts/` | Content |
| 13 | `import-lennys-transcripts.py` | Python version of transcript importer | `scripts/` | Content |
| 14 | `lib/tavily.mjs` | Tavily search library | `scripts/lib/` | Library |

---

## 🔧 Infrastructure Components

### Memory System
| Component | Purpose | Location |
|-----------|---------|----------|
| ORCA Memory API | FastAPI service for Supabase memory | `/home/keiko/orca-memory-api/` |
| TTL Cleanup | Remove expired volatile facts | Cron every 15 min |
| QMD Hooks | Auto-extract facts from conversations | Gateway integration |

### Cron Infrastructure
| Component | Purpose | Location |
|-----------|---------|----------|
| Health Check | Validate all jobs | `crons/health-check.mjs` |
| Watcher | Failure detection & alerting | `crons/watcher.mjs` |
| Run Logger | Persist job outputs | `crons/run-logger.mjs` |
| Config Validator | Check for misconfigurations | `crons/validate-config.mjs` |

### Bootstrap
| Component | Purpose | Location |
|-----------|---------|----------|
| load-secrets.mjs | Load secrets from Supabase Vault | `bootstrap/` |
| create_get_secret_rpc.sql | SQL for Vault RPC | `bootstrap/` |

---

## 📚 Documentation Files

| File | Purpose | Location |
|------|---------|----------|
| `AGENTS.md` | Agent operating instructions | Root |
| `SOUL.md` | Who I am — persona, values, vibe | Root |
| `IDENTITY.md` | Name, creature, emoji (template) | Root |
| `USER.md` | About Nate — preferences (template) | Root |
| `MEMORY.md` | Long-term curated memory | Root |
| `TOOLS.md` | Environment-specific notes | Root |
| `HEARTBEAT.md` | Heartbeat task list | Root |
| `FILES.md` | Workspace file manifest | Root |
| `TODO.md` | Active to-do list | Root |

---

## 🗄️ Data Directories

| Directory | Contents |
|-----------|----------|
| `memory/` | Daily session logs (YYYY-MM-DD.md) |
| `people/` | Contact records (LinkedIn intros) |
| `orca/` | ORCA work products (playbooks, PRDs, research) |
| `prds/` | Product Requirements Documents |
| `research/` | Research docs and design notes |
| `writing/` | Nate's writing system & references |
| `knowledge/` | External content libraries (Lenny's Podcast) |
| `cortex-content-engine/` | Blog queue, research logs, LinkedIn drafts |
| `dashboard/` | Next.js ops dashboard |

---

## 🔌 Integrations

| Service | Status | Purpose |
|---------|--------|---------|
| **Slack** | ✅ Active | Primary communication channel |
| **GitHub** | ✅ Active | Repos, PRs, issues |
| **Linear** | ✅ Active | Project management |
| **Notion** | ✅ Active | Docs, notes, databases |
| **Supabase** | ✅ Active | Database, auth, memory API |
| **Google Workspace** | ✅ Active | Gmail, Calendar, Drive |
| **Vercel** | ✅ Active | Deployments |
| **Bland.ai** | ✅ Active | Voice webhooks |
| **Tavily** | ✅ Active | Web search |
| **Reddit** | ⚠️ Limited | Research (network blocks) |
| **PostHog** | ✅ Active | Feature flags, analytics |
| **n8n** | ✅ Active | Automations |
| **Attio** | ✅ Active | CRM |
| **Stripe** | ✅ Active | Payments |

---

## 📊 Content Engine Output

### Blog Posts Generated (2026)

| Date | Title | Skill Published |
|------|-------|-----------------|
| 2026-02-28 | 5 OpenClaw Skills Every Founder Should Install | ✅ |
| 2026-03-01 | Persistent Memory for OpenClaw Agents | ✅ |
| 2026-03-01 | AI Chief of Staff with Calendar Brief | ✅ |
| 2026-03-01 | Connect AI Agents to Any Tool Using MCP | ✅ |
| 2026-03-02 | Personal Intelligence Network | ✅ |
| 2026-03-03 | Airbyte API Migration Case Study | ✅ |
| 2026-03-04 | Smart Notifications for AI Agents | ✅ |
| 2026-03-09 | Sleeper Agent PDF Attack Defense | ✅ |
| 2026-03-09 | Multi-Agent Open Source Maintenance | ✅ |
| 2026-03-11 | Git-Native AI Agents | ✅ |
| 2026-03-12 | Daily Standup Agent | ✅ |
| 2026-03-13 | From Demo to Production | ✅ |
| 2026-04-06 | Stop Taking Meeting Notes | ✅ |
| 2026-04-12 | AI-Powered Knowledge Base | ✅ |
| 2026-04-14 | The 5-Minute Morning Brief | ✅ |
| 2026-04-15 | Team Coordination AI Agent | ✅ |

---

## 🎯 Key Metrics

| Metric | Value |
|--------|-------|
| Total Skills | 21 |
| Active Cron Jobs | 5 (2 disabled) |
| Active Heartbeats | 0 |
| Scripts | 15+ |
| Blog Posts Generated | 16 |
| Contacts Logged | 18 |
| Memory Facts | 137+ |
| Days Operational | ~60 |

---

## 🔮 Future Roadmap

- [ ] Re-enable security/business advisory with optimized token usage
- [ ] Add more proactive agent capabilities
- [ ] Expand GitHub auto-maintenance to all ORCA repos
- [ ] Build visual dashboard for cron health
- [ ] Add more content distribution channels (Twitter, LinkedIn auto-post)

---

*This manifest is auto-generated. Last update: 2026-04-16*
