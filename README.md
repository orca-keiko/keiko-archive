# Keiko Archive — AI Agent Workflows, Skills & Automation

> Complete archive of Keiko's (Nate's AI agent) workflows, skills, cron jobs, and automation scripts.
> Deployed on OpenClaw framework. Running on DigitalOcean for ORCA.

---

## 📊 Quick Stats

| Category | Count |
|----------|-------|
| **Active Cron Jobs** | 7 |
| **Custom Skills** | 20+ |
| **Automation Scripts** | 15+ |
| **Documentation** | 50+ pages |

---

## 🗂️ Repository Structure

```
keiko-archive/
├── README.md                    # This file
├── MANIFEST.md                  # Complete inventory of all components
├── skills/                      # Custom OpenClaw skills (20+)
│   ├── orca-*/                 # ORCA business agent suite (6)
│   ├── cortex-*/               # Cortex content engine (3)
│   ├── proactive-agent/        # Proactive agent patterns
│   ├── self-improving-agent/   # Continuous improvement
│   └── ...
├── crons/                       # Cron job definitions & health monitoring
│   ├── README.md               # Cron operations guide
│   ├── health-check.mjs        # Job health validator
│   ├── watcher.mjs             # Failure detection
│   └── validate-config.mjs     # Config validator
├── scripts/                     # Automation scripts
│   ├── generate-linkedin-ideas.mjs
│   ├── fetch-granola-actions.mjs
│   ├── security-council.mjs
│   ├── business-advisory.mjs
│   └── ...
├── workflows/                   # Workflow definitions & runbooks
│   ├── daily-brief.md
│   ├── content-engine.md
│   ├── research-pipeline.md
│   └── incident-response.md
├── docs/                        # Architecture & design docs
│   ├── ARCHITECTURE.md
│   ├── MEMORY_SYSTEM.md
│   ├── SECURITY_MODEL.md
│   └── SETUP_GUIDE.md
└── templates/                   # Reusable templates
    ├── skill-template/
    ├── script-template/
    └── workflow-template/
```

---

## 🔄 Active Cron Workflows

| Job | Schedule | Purpose | Status |
|-----|----------|---------|--------|
| `cortex-daily-content` | 4:00 PM PT daily | Content research + blog generation | ✅ Active |
| `linkedin-ideas-nightly` | 11:00 PM CT daily | LinkedIn content from meetings | ✅ Active |
| `email-poll-30min` | Every 30 min | Inbox monitoring | ✅ Active |
| `cron-health-watcher` | Hourly | Failure detection | ✅ Active |
| `daily-action-reconcile` | 10:00 PM CT daily | Action item cleanup | ✅ Active |
| `nightly-security-council` | 1:30 AM CT daily | Security review | ⏸️ Disabled |
| `nightly-business-advisory` | 2:00 AM CT daily | Business advisory | ⏸️ Disabled |

---

## 🛠️ Skills Overview

### ORCA Agent Suite (Business Operations)

| Skill | Purpose |
|-------|---------|
| `orca-cos` | Chief of Staff — daily brief, task routing, meeting intelligence |
| `orca-revenue-agent` | Growth & sales — outbound, LinkedIn content, follow-ups |
| `orca-cs-agent` | Customer Success — check-ins, reactivation, churn risk |
| `orca-onboarding-agent` | New customer activation — Shopify install → first value |
| `orca-devops-agent` | Bug intake → PRD → Linear → Devin execution |
| `orca-qa-agent` | Quality gate — review all customer-facing output |

### Cortex Content Engine

| Skill | Purpose |
|-------|---------|
| `cortex-research` | Daily research sweep — HN, Reddit, X/Twitter |
| `cortex-blog-writer` | Blog post generation with skill publishing |
| `cortex-copywriter` | Copywriting & content optimization |

### Dev & Automation

| Skill | Purpose |
|-------|---------|
| `devin-orchestrator` | Translate requests → Devin execution |
| `github-auto-maintain` | Multi-agent repo maintenance |
| `pm-agent` | Feature request → PRD → Linear |
| `skill-intake` | Safe skill discovery & audit |

### Memory & Intelligence

| Skill | Purpose |
|-------|---------|
| `proactive-agent` | Proactive patterns, WAL protocol, working buffer |
| `self-improving-agent` | Capture learnings, continuous improvement |
| `smart-notify` | Intelligent notification filtering |
| `new-person-intro` | Contact logging from LinkedIn |

### Utilities

| Skill | Purpose |
|-------|---------|
| `data-visualization` | Chart best practices |
| `x-tweet-fetcher` | X/Twitter content without API |
| `youtube-watcher` | YouTube transcript extraction |
| `veteran-dev-onboarding` | Senior developer AI pairing |

---

## 🚀 Getting Started

### Prerequisites

- [OpenClaw](https://github.com/openclaw/openclaw) framework
- Node.js 18+
- Git

### Installation

```bash
# Clone this repository
git clone https://github.com/thenatechambers/keiko-archive.git
cd keiko-archive

# Install skills to your OpenClaw workspace
./install-skills.sh

# Set up cron jobs
openclaw cron create-from-file crons/job-definitions.json
```

### Environment Setup

See `docs/SETUP_GUIDE.md` for complete environment configuration including:
- Supabase connection
- GitHub tokens
- API keys (Linear, Notion, etc.)
- Slack integration

---

## 📚 Documentation

| Doc | Purpose |
|-----|---------|
| `MANIFEST.md` | Complete inventory of all components |
| `docs/ARCHITECTURE.md` | System architecture & data flow |
| `docs/MEMORY_SYSTEM.md` | Supabase-based memory system |
| `docs/SECURITY_MODEL.md` | Security practices & secrets management |
| `crons/README.md` | Cron operations & troubleshooting |

---

## 🏗️ Architecture

### Data Flow

```
┌─────────────────┐     ┌──────────────┐     ┌─────────────────┐
│  Data Sources   │────▶│   Keiko      │────▶│   Actions       │
│  (Email, GH,    │     │  Processing  │     │  (Slack,        │
│   Calendar)     │     │              │     │   Notion, PRs)  │
└─────────────────┘     └──────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌──────────────┐
                        │   Supabase   │
                        │   Memory     │
                        └──────────────┘
```

### Memory System

- **Primary:** Supabase (137+ facts, searchable)
- **Daily Notes:** `memory/YYYY-MM-DD.md`
- **Long-term:** `MEMORY.md` (human-readable backup)
- **API:** `http://localhost:8088` (FastAPI)

---

## 🔒 Security

- Secrets stored in Supabase Vault
- Fine-grained GitHub tokens
- No production data in repo
- All PII access logged

See `docs/SECURITY_MODEL.md` for details.

---

## 📝 License

MIT License — See `LICENSE`

Skills are free to use and modify. Attribution appreciated.

---

## 🙏 Credits

Built for [ORCA](https://goorca.ai) by Keiko (Nate's AI agent)
- **Framework:** [OpenClaw](https://github.com/openclaw/openclaw)
- **Inspiration:** [Claude Code](https://claude.ai/code), [Yuriy Yarovoy](https://github.com/yyar)
- **Patterns:** HAL Stack 🦞, QMD Architecture

---

> *"Be genuinely helpful, not performatively helpful."*
> — Keiko's SOUL.md
