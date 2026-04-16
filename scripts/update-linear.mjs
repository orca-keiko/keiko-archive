import { createClient } from '@supabase/supabase-js'

const PRD_CONTENT = `# Cortex Memory Dashboard — Implementation PRD

## Overview
Implement a multi-tenant memory dashboard at \`/dashboard/agents/[id]/memory\` that displays facts stored in the Supabase memory schema for each Cortex agent/deployment.

---

## Current State Analysis

### Nate-Keiko Dashboard (Reference Implementation)
**Location:** \`nate-keiko-dashboard.vercel.app/memory\`

**Current Queries (NOT multi-tenant):**
\`\`\`typescript
// app/api/memory-facts/route.ts
const { data: facts, error } = await supabase
  .from('facts')
  .select('*')
  .eq('deleted', false)
  .order('created_at', { ascending: false });

// app/api/memory-stats/route.ts  
const { data: facts, error } = await supabase
  .from('facts')
  .select('id, scope, tier')
  .eq('deleted', false);
\`\`\`

**Problem:** These queries return ALL facts from ALL tenants — no filtering by \`tenant_id\` or \`agent_id\`.

---

## Cortex Multi-Tenant Architecture

### Database Schema

**public.deployments** (The "Agent" in Cortex UI)
\`\`\`sql
- id (uuid) — deployment ID, used in URL /dashboard/agents/[id]
- org_id (uuid) — parent organization
- agent_slug (text) — display name
- agent_role (text) — e.g., "revenue_agent"
- team_name (text) — for team-based memory sharing
- status (text) — active, paused, etc.
\`\`\`

**memory.tenants**
\`\`\`sql
- id (uuid) — tenant ID (one per deployment)
- deployment_id (uuid) → public.deployments.id
- org_id (uuid)
- created_at, updated_at
\`\`\`

**memory.agents**
\`\`\`sql
- id (uuid) — agent ID
- tenant_id (uuid) → memory.tenants.id
- agent_key (text) — 'default' for single-agent tenants
- role (text) — agent role classification
\`\`\`

**memory.facts**
\`\`\`sql
- id (uuid)
- tenant_id (uuid) → memory.tenants.id
- agent_id (uuid) → memory.agents.id  
- content (text) — the actual fact
- scope (text) — 'company' (shared) or 'agent' (private)
- tier (text) — 'permanent', 'stable', 'daily', 'volatile'
- source (text) — where the fact came from
- metadata (jsonb)
- deleted (boolean)
- created_at, updated_at, expires_at
\`\`\`

### Memory Access Rules
1. **Tenant isolation:** Facts are ALWAYS filtered by \`tenant_id\`
2. **Agent visibility:** Agents see:
   - Facts with \`scope = 'company'\` (shared across tenant)
   - Facts with \`scope = 'agent'\` AND matching \`agent_id\` (private)
3. **Team sharing:** (Future) Facts may be shared across \`team_name\` via team_members table

---

## Implementation Plan

### 1. New API Routes

#### \`GET /api/agents/[id]/memory/facts\`
Returns paginated, filtered facts for the agent's tenant.

**Implementation:**
\`\`\`typescript
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // 1. Get deployment → tenant_id
  const { data: tenant } = await supabase
    .from('tenants')
    .select('id')
    .eq('deployment_id', params.id)
    .single();
  
  if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });
  
  // 2. Get agent_id for this tenant
  const { data: agent } = await supabase
    .from('agents')
    .select('id')
    .eq('tenant_id', tenant.id)
    .eq('agent_key', 'default')
    .single();
  
  if (!agent) return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  
  // 3. Parse query params
  const searchParams = request.nextUrl.searchParams;
  const scope = searchParams.get('scope'); // 'all' | 'company' | 'agent'
  const tier = searchParams.get('tier');   // filter by tier
  const query = searchParams.get('q');     // search content
  const limit = parseInt(searchParams.get('limit') || '50');
  const offset = parseInt(searchParams.get('offset') || '0');
  
  // 4. Build query
  let dbQuery = supabase
    .from('facts')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('deleted', false);
  
  // Apply scope filter
  if (scope === 'agent') {
    dbQuery = dbQuery.eq('scope', 'agent').eq('agent_id', agent.id);
  } else if (scope === 'company') {
    dbQuery = dbQuery.eq('scope', 'company');
  } else {
    // 'all' — agent-private + company-shared
    dbQuery = dbQuery.or(\`agent_id.eq.\${agent.id},scope.eq.company\`);
  }
  
  // Apply tier filter
  if (tier) dbQuery = dbQuery.eq('tier', tier);
  
  // Apply search
  if (query) dbQuery = dbQuery.ilike('content', \`%\${query}%\`);
  
  // Execute with pagination
  const { data: facts, error, count } = await dbQuery
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  
  return NextResponse.json({ facts, count, tenant_id: tenant.id, agent_id: agent.id });
}
\`\`\`

#### \`GET /api/agents/[id]/memory/stats\`
Returns memory statistics for the dashboard header cards.

**Implementation:**
\`\`\`typescript
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Same tenant/agent lookup as above...
  
  // Get stats in parallel
  const [
    { count: totalFacts },
    { count: companyFacts },
    { count: agentFacts },
    tierStats
  ] = await Promise.all([
    // Total visible facts
    supabase.from('facts')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', tenant.id)
      .or(\`agent_id.eq.\${agent.id},scope.eq.company\`)
      .eq('deleted', false),
    
    // Company-shared facts
    supabase.from('facts')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', tenant.id)
      .eq('scope', 'company')
      .eq('deleted', false),
    
    // Agent-private facts
    supabase.from('facts')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', tenant.id)
      .eq('scope', 'agent')
      .eq('agent_id', agent.id)
      .eq('deleted', false),
    
    // Tier breakdown
    supabase.from('facts')
      .select('tier')
      .eq('tenant_id', tenant.id)
      .or(\`agent_id.eq.\${agent.id},scope.eq.company\`)
      .eq('deleted', false)
      .then(({ data }) => {
        const counts = { permanent: 0, stable: 0, daily: 0, volatile: 0 };
        data?.forEach(f => counts[f.tier] = (counts[f.tier] || 0) + 1);
        return counts;
      })
  ]);
  
  return NextResponse.json({
    total: totalFacts || 0,
    company: companyFacts || 0,
    agent: agentFacts || 0,
    tiers: tierStats
  });
}
\`\`\`

#### \`DELETE /api/agents/[id]/memory/facts/[factId]\`
Soft-delete a fact (set \`deleted = true\`).

#### \`PATCH /api/agents/[id]/memory/facts/[factId]\`
Update fact metadata (tier, content, expires_at).

---

### 2. New Page Route

#### \`app/dashboard/agents/[id]/memory/page.tsx\`

**Structure (similar to nate-keiko/memory):**
\`\`\`typescript
export default async function AgentMemoryPage({
  params
}: {
  params: { id: string }
}) {
  // Verify user has access to this deployment
  // (Use existing auth pattern from other agent pages)
  
  return (
    <div className="space-y-6">
      <MemoryStatsHeader deploymentId={params.id} />
      <MemoryFactsTable deploymentId={params.id} />
    </div>
  );
}
\`\`\`

**Components to create:**
- \`MemoryStatsHeader\` — Stats cards (Total, Company, Agent, Tier breakdown)
- \`MemoryFactsTable\` — Paginated table with search/filter
- \`MemoryFactRow\` — Individual fact with edit/delete actions
- \`MemorySearchBar\` — Search + filter controls

---

### 3. UI Components (Reusable from nate-keiko)

**Copy/adapt from \`nate-keiko-dashboard\`:**
- \`TierBadge\` — Color-coded tier indicator
- \`ScopeBadge\` — "Company" vs "Agent" badge
- \`FactContent\` — Expandable/collapsible fact display
- \`DeleteConfirmationDialog\`
- \`EditFactDialog\`

**New components needed:**
- \`TenantGuard\` — Verify user has access to tenant before loading
- \`MemoryEmptyState\` — Nice empty state when no facts exist

---

### 4. Security Considerations

**Critical:** Every query MUST include:
1. **Tenant ID check** — \`eq('tenant_id', tenant.id)\`
2. **Agent scope check** — \`or(agent_id.eq.\${agent.id},scope.eq.company)\`
3. **Soft-delete check** — \`eq('deleted', false)\`

**Auth flow:**
\`\`\`typescript
// In each API route:
1. Get current user from Supabase auth
2. Verify user has access to the deployment (check org membership)
3. Only then query memory.facts
\`\`\`

---

### 5. Migration Path

**Phase 1: Basic Read-Only Dashboard**
- Create API routes (facts, stats)
- Create page with stats + table
- Deploy to staging

**Phase 2: Search & Filter**
- Add search bar
- Add scope/tier filters
- Add pagination

**Phase 3: Edit/Delete**
- Add soft-delete
- Add fact editing
- Add tier changes

**Phase 4: Advanced Features**
- Bulk operations
- Export to JSON
- Memory insights/analytics

---

## Files to Create/Modify

### New Files
\`\`\`
app/dashboard/agents/[id]/memory/page.tsx
app/api/agents/[id]/memory/facts/route.ts
app/api/agents/[id]/memory/stats/route.ts
app/api/agents/[id]/memory/facts/[factId]/route.ts
components/memory/MemoryStatsHeader.tsx
components/memory/MemoryFactsTable.tsx
components/memory/MemorySearchBar.tsx
components/memory/TierBadge.tsx
components/memory/ScopeBadge.tsx
\`\`\`

### Reference Files (nate-keiko-dashboard)
\`\`\`
app/memory/page.tsx
app/api/memory-facts/route.ts
app/api/memory-stats/route.ts
components/memory/MemoryStatsCards.tsx
components/memory/FactsTable.tsx
\`\`\`

---

## Testing Checklist

- [ ] Facts from tenant A don't appear in tenant B's dashboard
- [ ] Agent-private facts only visible to that agent
- [ ] Company facts visible to all agents in tenant
- [ ] Soft-deleted facts don't appear
- [ ] Search filters work correctly
- [ ] Tier filters work correctly
- [ ] Scope filters work correctly
- [ ] Pagination works for large fact sets

---

## Open Questions

1. **Team-based sharing:** Should facts with \`team_name\` be visible to all team members? (Requires team_members table join)
2. **Fact creation:** Should users be able to manually add facts via UI?
3. **Import/Export:** Do we need JSON import/export for memory migration?
4. **Retention:** Should we show when facts will expire (expires_at)?

---

**Related:** See \`nate-keiko-dashboard\` implementation for UI patterns and component structure.
`;

// Load secrets
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey, { auth: { persistSession: false } });

const { data: token, error: tokenError } = await supabase.rpc('get_secret', { secret_name: 'LINEAR_SECRET_TOKEN' });
if (tokenError || !token) {
  console.error('Failed to load Linear token:', tokenError);
  process.exit(1);
}

// First, find the issue by identifier
const searchResponse = await fetch('https://api.linear.app/graphql', {
  method: 'POST',
  headers: {
    'Authorization': token,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    query: `
      query {
        issues(filter: { title: { contains: "Memory Dashboard" } }) {
          nodes {
            id
            identifier
            title
          }
        }
      }
    `
  })
});

const searchData = await searchResponse.json();
if (searchData.errors) {
  console.error('Search error:', searchData.errors);
  process.exit(1);
}

const issue = searchData.data.issues.nodes.find(i => i.identifier === 'COR-13');
if (!issue) {
  console.error('Issue COR-13 not found');
  console.log('Available issues:', searchData.data.issues.nodes);
  process.exit(1);
}

console.log('Found issue:', issue.id, issue.identifier);

// Update the issue with the PRD
const updateResponse = await fetch('https://api.linear.app/graphql', {
  method: 'POST',
  headers: {
    'Authorization': token,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    query: `
      mutation IssueUpdate($id: String!, $input: IssueUpdateInput!) {
        issueUpdate(id: $id, input: $input) {
          success
          issue {
            id
            identifier
            title
          }
        }
      }
    `,
    variables: {
      id: issue.id,
      input: {
        description: PRD_CONTENT
      }
    }
  })
});

const updateData = await updateResponse.json();
if (updateData.errors) {
  console.error('Update error:', updateData.errors);
  process.exit(1);
}

console.log('✅ Updated Linear ticket', updateData.data.issueUpdate.issue.identifier, 'with full PRD');
