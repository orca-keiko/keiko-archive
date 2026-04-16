# Memory System

## Overview

Keiko uses a multi-tier memory system based on Yuriy Yarovoy's QMD (Question-Message-Document) architecture.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Memory Tiers                              │
├─────────────┬─────────────┬─────────────┬───────────────────────┤
│  Permanent  │   Stable    │    Daily    │       Volatile        │
│  (Identity) │  (Projects) │  (Tasks)    │    (Ephemeral)        │
├─────────────┼─────────────┼─────────────┼───────────────────────┤
│ • Who I am  │ • Active    │ • Today's   │ • Temporary context   │
│ • Infra     │   projects  │   todos     │ • Scratch notes       │
│ • Team      │ • Customer  │ • Current   │ • Cache               │
│   info      │   status    │   blockers  │                       │
├─────────────┴─────────────┴─────────────┴───────────────────────┤
│                         Supabase (Primary)                       │
│              memory schema (multi-tenant RLS)                    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      MEMORY.md (Backup)                          │
│              Human-readable snapshot (periodic)                  │
└─────────────────────────────────────────────────────────────────┘
```

## Memory API

### Endpoints
```
GET  /health           → Health check
POST /v1/facts/upsert → Store a fact
POST /v1/facts/search → Semantic search
```

### Schema
```sql
create table memory.facts (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null,
    agent_id uuid,
    scope text check (scope in ('company', 'agent')),
    agent_key text,
    tier text check (tier in ('permanent', 'stable', 'daily', 'volatile')),
    category text,
    fact text not null,
    content_vector vector(1536),
    content_tsv tsvector,
    source text,
    confidence float,
    expires_at timestamp,
    created_at timestamp default now(),
    updated_at timestamp default now()
);
```

## QMD Hooks

Automatic memory extraction on:
1. `message:received` — User message context
2. `agent:bootstrap` — Session startup
3. `message:sent` — Agent response

## Memory Extraction Rules

### Always Extract
- Decisions made with Nate
- New project information
- Infrastructure changes
- Bug fixes and lessons
- Contact information

### Never Extract
- Customer PII (unless necessary)
- Temporary scratch notes
- Draft content
- Duplicate information

## Search

### Semantic Search
Uses vector similarity (OpenAI embeddings):
```javascript
const results = await memory.search({
  query: "What projects are active?",
  limit: 10
});
```

### Full-Text Search
Uses PostgreSQL tsvector:
```sql
select * from memory.facts 
where content_tsv @@ plainto_tsquery('english', 'cortex deployment');
```

## Memory Maintenance

### TTL Cleanup
Runs every 15 minutes:
```bash
*/15 * * * * /home/keiko/orca-memory-api/cron/ttl-cleanup.sh
```

### Periodic Review
Use heartbeat to:
1. Review daily notes
2. Identify significant events
3. Update MEMORY.md
4. Archive outdated info

## Backup Strategy

1. **Primary:** Supabase (automated backups)
2. **Secondary:** MEMORY.md (human-readable)
3. **Tertiary:** Daily notes in git

## Usage Examples

### Writing a Fact
```javascript
// Using memory-write.mjs
await memory.upsert({
  tenant_id: '578450a7-...',
  agent_key: 'keiko',
  tier: 'stable',
  category: 'projects',
  fact: 'Cortex provisioning engine v1 is live',
  source: 'conversation'
});
```

### Searching
```javascript
// Using memory_search tool
const results = await memory_search({
  query: "cortex blog workflow",
  maxResults: 5
});
```

## Memory Stats

| Metric | Value |
|--------|-------|
| Total Facts | 137+ |
| Permanent | ~20 |
| Stable | ~80 |
| Daily | ~30 |
| Volatile | ~10 |

## Best Practices

1. **Write it down** — Mental notes don't persist
2. **Categorize** — Use consistent categories
3. **Set TTL** — Volatile facts should expire
4. **Review weekly** — Archive stale information
5. **Cite sources** — Include path#line in responses
