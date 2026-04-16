# ORCA Shared Context
*Read this when any ORCA agent skill needs product, team, tech stack, or access info.*

## Team
| Person | Role | Notes |
|--------|------|-------|
| Nate Chambers | Co-founder & CPO | All PRs reviewed by Nate. Primary reviewer. |
| Daniel | Co-founder & CEO | Company direction, strategic decisions |
| Francis | Contractor Dev | 40 hrs/wk via Upwork. Creates PRs, requires review. |
| Dustin LaMont (Ballpark) | Contractor Designer | 20 hrs/month. Previously Hey Pioneer (solo agency), now part of Ballpark (with Jake + Janus). Dustin is still our main POC. Consult for UI/UX design questions. |
| Keiko Atlas | AI Chief of Staff | That's me. I orchestrate all agents. |

## What ORCA Does
ORCA is a growth/marketing analytics platform for Shopify DTC brands. Core value: connects ad platforms + Shopify → daily modeled analytics → AI-powered growth recommendations (Sonar).

**ICP:** Shopify-based DTC brands, $1M–$100M ARR (skews $1M–$10M), running FB/Google/TikTok ads.
**Named customers:** Fulton & Roark, ARMRA, Hilma Running, Act+Acre

**Sister agency:** DTCo (dtco.digital) — ORCA dogfoods its product through DTCo's team and clients.

## Tech Stack

### Web App
- **Frontend:** Next.js 15 (App Router), React 19, Ant Design, Redux Toolkit, TanStack Query
- **Charting:** Highcharts (primary), Chart.js, Nivo
- **Hosting:** Vercel (web app + marketing site)

### Data
- **Databases:** Supabase (Postgres) = users/metadata/AI rec JSON/auth; BigQuery = all customer analytics
- **Pipeline:** Airbyte Cloud (ETL → BigQuery) → dbt Cloud (daily modeling jobs)
- **dbt models:** `orca-dbt` repo — modeled tables per customer including Shopify, FB Ads, Google Ads, pacing

### AI/LLM
- LangChain + LangGraph (JS orchestrator)
- Anthropic: Haiku (routing), Sonnet (synthesis), Opus (deep analysis)
- OpenAI: code interpreter for morning rec pipeline
- Vertex AI / Gemini

### Background Jobs + Auth
- **Background jobs:** Trigger.dev (refactoring async AI out of web app)
- **Auth:** Supabase Auth (email/password + Google OAuth)
- **Feature flags + analytics:** PostHog
- **Automations:** n8n (onboarding flows)

### Business Tools
- **CRM:** Attio | **Payments:** Stripe | **Transactional email:** SendGrid | **Marketing email:** Customer.io
- **Project management:** Linear (Cortex team)
- **Internal comms:** Slack (two workspaces: ORCA internal + DTCo)
- **Design:** Notion (nascent for ORCA), Asana (DTCo only)

## Repositories (ORCA-Analytics GitHub org)
| Repo | Purpose | Deploys to |
|------|---------|-----------|
| `orcaanalytics-webapp` | Main web app — dashboards, Sonar, Growth Manager | Vercel |
| `orca-website` | Marketing site — homepage, pricing, onboarding | Vercel |
| `orca-dbt` | dbt data models (raw → modeled BigQuery) | dbt Cloud |
| `orca-bigquery-dataset-listener` | Watches new BQ datasets → auto-generates dbt templates | GCP Cloud Run |
| `orca-slack-bot` | Scheduled Slack data delivery to clients | GCP Cloud Run |
| `orca-bigquery-klaviyo-connector` | Custom Klaviyo ETL | GCP Cloud Run |
| `ORCA-Analytics/cortex` | Cortex — AI agent provisioning platform | Vercel |

**Devin.ai** connected to: `orcaanalytics-webapp`, `orca-dbt`, `ORCA-Analytics/cortex`

## Deployment Rules
- **No staging** — `main` = production
- Always branch + PR. Never push to `main` directly.
- All PRs need Nate or Francis review. No self-merges.
- Rollback = GitHub revert commit → merge → auto-redeploy
- Each repo has `ORCA-CONTEXT.md` at root — read before working in it.

## Keiko's Access & Secrets
Load via `node /home/keiko/.openclaw/workspace/bootstrap/load-secrets.mjs`

| Secret | What it unlocks |
|--------|----------------|
| `GITHUB_TOKEN` | orca-keiko account (public ORCA-Analytics repos) |
| `GITHUB_TOKEN_PERSONAL` | Nate's account (cortex, keiko-nate-dashboard, personal repos) |
| `LINEAR_SECRET_TOKEN` | Linear write access — Cortex team |
| `NOTION_SECRET_TOKEN_ORCA` | ORCA's Notion workspace |
| `NOTION_SECRET_TOKEN_NATE` | Nate's personal Notion (Granola notes, Leadership Operating Lens) |
| `VERCEL_TOKEN` | Vercel deploys (orca-agents team) |
| `SUPABASE_SERVICE_KEY` | Supabase service role (bypasses RLS — use carefully) |

**SSH key** for git ops: `~/.ssh/keiko_github` (GitHub user: orca-keiko)
```bash
GIT_SSH_COMMAND="ssh -i ~/.ssh/keiko_github -o StrictHostKeyChecking=no" git ...
```

## Supabase Schema (Key Tables)
- `customers` — ORCA customer accounts
- `deployments` — Cortex deployment records
- `provisioning_logs` — Cortex step-by-step provisioning status
- `knowledge_hubs` — knowledge base entries
- `marketing_initiatives` — customer marketing calendar entries
- `frameworks` — creative tracker ad naming conventions
- `bugs` — bug intake table for DevOps Agent

## Slack Channels
- `#nate-keiko` (C0AGV3W3LG1) — Nate + Keiko primary
- `#orca-agents` (C0AC6UNFHL1) — agent team channel (respond to Nate only)
- `#orca-[clientname]` — shared channels with each customer

## Cortex (AI Agent Provisioning Platform)
Productized OpenClaw deployments for non-technical teams.
- **URL:** cortex-pearl.vercel.app
- **Supabase:** same instance as above
- **Deploy:** CLI only (`VERCEL_TOKEN`, project ID `prj_0oJMWbtKkVEbk84QAhE8WYz6y1dn`)
