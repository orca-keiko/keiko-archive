# Architecture Overview

## System Architecture

Keiko is an AI agent built on the OpenClaw framework, deployed on DigitalOcean for ORCA.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           Keiko Agent                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐  │
│  │   Skills     │  │    Cron      │  │   Scripts    │  │  Memory    │  │
│  │   (21)       │  │   Jobs (7)   │  │   (15+)      │  │  System    │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └─────┬──────┘  │
│         │                 │                 │                │         │
│         └─────────────────┴─────────────────┴────────────────┘         │
│                                    │                                   │
│                         ┌──────────▼──────────┐                        │
│                         │   OpenClaw Gateway   │                        │
│                         │   (QMD Hooks)        │                        │
│                         └──────────┬──────────┘                        │
└────────────────────────────────────┼────────────────────────────────────┘
                                     │
┌────────────────────────────────────┼────────────────────────────────────┐
│                         External Services                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │  Slack   │ │  GitHub  │ │  Linear  │ │  Notion  │ │ Supabase │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │  Gmail   │ │ Calendar │ │  Drive   │ │ Tavily   │ │ Vercel   │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
└────────────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Inbound Data
```
Email/Calendar/GitHub → OpenClaw Gateway → Message Router → Skill/Script Handler
```

### 2. Outbound Actions
```
Skill/Script Handler → Action Executor → External Service API → Slack/GitHub/etc.
```

### 3. Memory Persistence
```
Conversation/Message → QMD Hook → Memory Extraction → Supabase Store
                                          ↓
                                   Search/Recall ← Future Conversations
```

## Component Details

### Skills Layer
- **Location:** `skills/`
- **Count:** 21 custom skills
- **Format:** SKILL.md + optional scripts/assets
- **Purpose:** Domain-specific capabilities (ORCA operations, content, dev)

### Cron Layer
- **Location:** `crons/` + OpenClaw daemon
- **Active Jobs:** 5 (2 disabled)
- **Purpose:** Scheduled automation (research, monitoring, health checks)

### Script Layer
- **Location:** `scripts/`
- **Count:** 15+ automation scripts
- **Languages:** JavaScript (Node.js)
- **Purpose:** One-off and scheduled tasks

### Memory System
- **Primary:** Supabase (137+ facts)
- **API:** FastAPI service (port 8088)
- **Backup:** MEMORY.md (human-readable)
- **Daily Notes:** memory/YYYY-MM-DD.md

## Security Model

### Secrets Management
```
Supabase Vault (encrypted)
    ↓
bootstrap/load-secrets.mjs (gateway startup)
    ↓
Environment variables
    ↓
Scripts/Skills
```

### Token Scoping
- **GITHUB_TOKEN:** Public ORCA repos only
- **GITHUB_TOKEN_PERSONAL:** Full access (Nate's repos)
- **Service keys:** Service role (bypass RLS) — careful use only

### Access Boundaries
| Can Do | Cannot Do |
|--------|-----------|
| Create branches/PRs | Merge own PRs |
| Read customer data | Delete production data |
| Post to internal Slack | Post to client Slack |
| Update docs/memory | Modify auth/RLS |

## Deployment

### Host
- **Provider:** DigitalOcean
- **OS:** Ubuntu 22.04
- **Size:** 2 vCPU, 4GB RAM

### Services
- **OpenClaw Gateway:** systemd service
- **Memory API:** systemd service (port 8088)
- **Bland Webhook:** Node.js (port 3001) + Caddy reverse proxy

### Domains
- `keiko.goorca.ai` — Webhook endpoint
- `cortex-pearl.vercel.app` — Cortex platform

## Scaling Considerations

### Current Limits
- Cron jobs: ~10 (gateway constraint)
- Memory: Supabase row limits
- API calls: Rate limited by providers

### Future Scaling
- Multiple agent instances (sharding)
- Redis for job queues
- Separate worker nodes

## Monitoring

### Health Checks
- Cron health: `crons/health-check.mjs`
- Gateway status: `openclaw status`
- Memory API: `curl localhost:8088/health`

### Alerting
- Slack alerts on cron failures
- Log aggregation: `crons/run-log.jsonl`

## Dependencies

### Required
- Node.js 18+
- OpenClaw framework
- Git

### Optional
- Supabase (for memory)
- Docker (for isolation)
- Python 3 (for some scripts)

## Configuration

### Environment Variables
```bash
# Required
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
MEMORY_API_URL=http://localhost:8088
MEMORY_AGENT_KEY=keiko

# Services
GITHUB_TOKEN=
GITHUB_TOKEN_PERSONAL=
LINEAR_SECRET_TOKEN=
NOTION_SECRET_TOKEN_ORCA=
NOTION_SECRET_TOKEN_NATE=
TAVILY_API_KEY=
VERCEL_TOKEN=

# Communication
SLACK_BOT_TOKEN=
GOG_ACCOUNT=keiko@goorca.ai
```

### Files
- `.env` — Local overrides (gitignored)
- `/etc/environment` — Production secrets
- `~/.openclaw/config.json` — Gateway config
