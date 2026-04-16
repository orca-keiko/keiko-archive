const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  { auth: { persistSession: false } }
);

async function main() {
  const { data: token } = await supabase.rpc('get_secret', { secret_name: 'NOTION_SECRET_TOKEN_ORCA' });
  
  if (!token) {
    console.error('No Notion token found');
    process.exit(1);
  }

  const parentPageId = '3142b805-5c18-81dc-b87b-e1293cfab49b';

  // Create the page
  const pageResponse = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28'
    },
    body: JSON.stringify({
      parent: { page_id: parentPageId },
      properties: {
        'title': { title: [{ text: { content: 'Cortex-per-Client: Architecture & Implementation Plan' } }] }
      }
    })
  });

  const page = await pageResponse.json();
  
  if (page.error) {
    console.error('Error creating page:', page.error);
    process.exit(1);
  }

  console.log('Created page:', page.id);

  // Add content blocks
  const blocks = [
    {
      object: 'block',
      type: 'callout',
      callout: {
        icon: { emoji: '💡' },
        rich_text: [{ text: { content: 'Status: DRAFT | Author: Keiko Atlas | Date: April 6, 2026' } }]
      }
    },
    {
      object: 'block',
      type: 'heading_1',
      heading_1: { rich_text: [{ text: { content: 'Executive Summary' } }] }
    },
    {
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [{ text: { content: 'This document outlines the architecture for provisioning a dedicated Cortex AI agent for every ORCA client. Each agent will have secure access to the client\'s specific ORCA analytics data, understand ORCA\'s metrics definitions and data schema, and be able to push insights to external tools like Notion, Google Drive, and Slack on demand.' } }]
      }
    },
    {
      object: 'block',
      type: 'divider',
      divider: {}
    },
    {
      object: 'block',
      type: 'heading_1',
      heading_1: { rich_text: [{ text: { content: '1. Core Concept: One Agent Per Client' } }] }
    },
    {
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [{ text: { content: 'Instead of a single shared agent accessing all client data, each ORCA customer gets their own isolated Cortex agent deployment with:' } }]
      }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Dedicated compute (DigitalOcean droplet)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Isolated workspace with read-only access to their BigQuery dataset only' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Shared ORCA knowledge base (metrics definitions, schema documentation)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Client-specific knowledge (their business, goals, team)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Direct Slack integration to their workspace' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Export capabilities to Notion, Google Drive, Sheets' } }] }
    },
    {
      object: 'block',
      type: 'heading_1',
      heading_1: { rich_text: [{ text: { content: '2. Architecture Overview' } }] }
    },
    {
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [{ text: { content: 'Three-layer architecture: (1) ORCA Data API Layer, (2) Cortex Provisioning Layer, (3) Client Agent Layer.' } }]
      }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: 'Layer 1: ORCA Data API (New)' } }] }
    },
    {
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [{ text: { content: 'Currently, ORCA data lives in BigQuery and is accessed via the web app. We need to wrap this in secure APIs that Cortex agents can query.' } }]
      }
    },
    {
      object: 'block',
      type: 'heading_3',
      heading_3: { rich_text: [{ text: { content: '2.1.1 API Requirements' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'GET /metrics — List all available metrics with definitions, formulas, and data sources' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'GET /metrics/{id}/data — Query metric values with date range, filters, granularity' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'GET /reports/daily-summary — Daily performance snapshot (revenue, spend, ROAS, etc.)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'GET /reports/channel-performance — Breakdown by channel (FB, Google, TikTok, Organic)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'GET /reports/cohort-analysis — LTV, retention, repeat purchase rate' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'POST /queries/custom — Natural language to SQL endpoint (or pre-built queries)' } }] }
    },
    {
      object: 'block',
      type: 'heading_3',
      heading_3: { rich_text: [{ text: { content: '2.1.2 Security Model' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'API keys scoped per customer (issued during Cortex onboarding)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Row-level security enforced at BigQuery level (customer_id filter)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Rate limiting per API key (100 req/min default)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Request/response logging to Supabase (for audit trail)' } }] }
    },
    {
      object: 'block',
      type: 'heading_3',
      heading_3: { rich_text: [{ text: { content: '2.1.3 Implementation Options' } }] }
    },
    {
      object: 'block',
      type: 'table',
      table: {
        table_width: 3,
        has_column_header: true,
        has_row_header: false,
        children: [
          {
            type: 'table_row',
            table_row: {
              cells: [
                [{ text: { content: 'Option' } }],
                [{ text: { content: 'Pros' } }],
                [{ text: { content: 'Cons' } }]
              ]
            }
          },
          {
            type: 'table_row',
            table_row: {
              cells: [
                [{ text: { content: 'A. Cloud Functions' } }],
                [{ text: { content: 'Fast to build, auto-scaling, pay per use' } }],
                [{ text: { content: '60s timeout, cold starts, less control' } }]
              ]
            }
          },
          {
            type: 'table_row',
            table_row: {
              cells: [
                [{ text: { content: 'B. Cloud Run Services' } }],
                [{ text: { content: 'Longer timeouts, containerized, scales to zero' } }],
                [{ text: { content: 'More complex deployment' } }]
              ]
            }
          },
          {
            type: 'table_row',
            table_row: {
              cells: [
                [{ text: { content: 'C. Dedicated API Server' } }],
                [{ text: { content: 'Full control, can handle complex queries' } }],
                [{ text: { content: 'Infrastructure overhead, higher cost' } }]
              ]
            }
          }
        ]
      }
    },
    {
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [
          { text: { content: 'Recommendation: ' } },
          { text: { content: 'Start with Option B (Cloud Run)', annotations: { bold: true } } },
          { text: { content: ' for flexibility. Can migrate to C later if needed.' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: 'Layer 2: Cortex Provisioning' } }] }
    },
    {
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [{ text: { content: 'Extend the existing Cortex provisioning engine (see PRD: cortex-provisioning-engine-v1) to handle ORCA-specific setup.' } }]
      }
    },
    {
      object: 'block',
      type: 'heading_3',
      heading_3: { rich_text: [{ text: { content: '2.2.1 New Provisioning Steps' } }] }
    },
    {
      object: 'block',
      type: 'numbered_list_item',
      numbered_list_item: { rich_text: [{ text: { content: 'Generate ORCA API key for customer (scoped to their BigQuery dataset)' } }] }
    },
    {
      object: 'block',
      type: 'numbered_list_item',
      numbered_list_item: { rich_text: [{ text: { content: 'Clone orca-knowledge-base into agent workspace (shared metrics definitions)' } }] }
    },
    {
      object: 'block',
      type: 'numbered_list_item',
      numbered_list_item: { rich_text: [{ text: { content: 'Configure ORCA_API_URL and ORCA_API_KEY in agent env' } }] }
    },
    {
      object: 'block',
      type: 'numbered_list_item',
      numbered_list_item: { rich_text: [{ text: { content: 'Load customer-specific context (team, goals, preferences from onboarding)' } }] }
    },
    {
      object: 'block',
      type: 'heading_3',
      heading_3: { rich_text: [{ text: { content: '2.2.2 Agent Workspace Structure' } }] }
    },
    {
      object: 'block',
      type: 'code',
      code: {
        language: 'plain text',
        rich_text: [{ text: { content: '/home/openclaw/.openclaw/agents/main/workspace/\n├── 00-orca-shared-context/          # Cloned from orca-knowledge-base\n│   ├── metrics-definitions.md\n│   ├── data-schema.md\n│   ├── formulas-reference.md\n│   └── common-queries.md\n├── 01-customer-context/             # From onboarding answers\n│   ├── company-profile.md\n│   ├── team-structure.md\n│   ├── goals-kpis.md\n│   └── integration-details.md\n├── 02-agent-config/\n│   ├── ORCA-CONTEXT.md              # Combined reference doc\n│   └── TOOLS.md                     # API endpoints, available actions\n└── .env                             # ORCA_API_KEY, ORCA_API_URL' } }]
      }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: 'Layer 3: Client Agent Capabilities' } }] }
    },
    {
      object: 'block',
      type: 'heading_3',
      heading_3: { rich_text: [{ text: { content: '2.3.1 Core Skills to Build' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: {
        rich_text: [
          { text: { content: 'orca-data-query: ', annotations: { bold: true } } },
          { text: { content: 'Query ORCA APIs using natural language. "What was yesterday\'s revenue?" → GET /reports/daily-summary' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: {
        rich_text: [
          { text: { content: 'orca-insights-export: ', annotations: { bold: true } } },
          { text: { content: 'Push insights to Notion, Google Drive, Sheets. Creates formatted reports with charts.' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: {
        rich_text: [
          { text: { content: 'orca-alert-monitor: ', annotations: { bold: true } } },
          { text: { content: 'Proactive monitoring for anomalies (spend spike, ROAS drop). Sends alerts to Slack.' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: {
        rich_text: [
          { text: { content: 'orca-recommendations: ', annotations: { bold: true } } },
          { text: { content: 'Daily/weekly growth recommendations based on data trends.' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'heading_1',
      heading_1: { rich_text: [{ text: { content: '3. Shared ORCA Context' } }] }
    },
    {
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [{ text: { content: 'Every ORCA Cortex agent needs baseline knowledge about ORCA\'s data model, metrics, and best practices.' } }]
      }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: '3.1 Knowledge Base Contents' } }] }
    },
    {
      object: 'block',
      type: 'toggle',
      toggle: {
        rich_text: [{ text: { content: 'metrics-definitions.md', annotations: { code: true } } }],
        children: [
          {
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [{ text: { content: 'Comprehensive glossary of all ORCA metrics:' } }]
            }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'Revenue (gross, net, by channel, by product)' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'ROAS, MER, CAC, LTV, AOV' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'Attribution models (first-click, last-click, linear, data-driven)' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'Pacing metrics (spend pacing, revenue pacing)' } }] }
          }
        ]
      }
    },
    {
      object: 'block',
      type: 'toggle',
      toggle: {
        rich_text: [{ text: { content: 'data-schema.md', annotations: { code: true } } }],
        children: [
          {
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [{ text: { content: 'BigQuery table structure and relationships:' } }]
            }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'shopify_orders — order-level data' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'facebook_ads, google_ads, tiktok_ads — ad platform data' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'klaviyo_events — email/sms data' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'daily_metrics — rolled up daily aggregations' } }] }
          }
        ]
      }
    },
    {
      object: 'block',
      type: 'toggle',
      toggle: {
        rich_text: [{ text: { content: 'formulas-reference.md', annotations: { code: true } } }],
        children: [
          {
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [{ text: { content: 'SQL formulas and calculation logic:' } }]
            }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'How MER is calculated from raw tables' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'Attribution logic and window definitions' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: 'Cohort analysis methodology' } }] }
          }
        ]
      }
    },
    {
      object: 'block',
      type: 'toggle',
      toggle: {
        rich_text: [{ text: { content: 'common-queries.md', annotations: { code: true } } }],
        children: [
          {
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [{ text: { content: 'Pre-built SQL patterns agents can reference:' } }]
            }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: '"Top products by revenue last 30 days"' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: '"Channel performance MTD vs last month"' } }] }
          },
          {
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: { rich_text: [{ text: { content: '"Repeat purchase rate by cohort"' } }] }
          }
        ]
      }
    },
    {
      object: 'block',
      type: 'heading_1',
      heading_1: { rich_text: [{ text: { content: '4. Implementation Phases' } }] }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: 'Phase 0: Foundation (2-3 weeks)' } }] }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Create orca-knowledge-base repo with shared context docs' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Build ORCA Data API MVP (Cloud Run, 3 endpoints: /metrics, /daily-summary, /channel-performance)' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Implement API key generation and BigQuery row-level security' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Test with one pilot customer (DTCo)' } }], checked: false }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: 'Phase 1: Core Agent (2-3 weeks)' } }] }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Build orca-data-query skill with natural language interface' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Implement Notion export integration' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Add Google Drive/Sheets export' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Update Cortex provisioning to include ORCA setup steps' } }], checked: false }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: 'Phase 2: Scale (2-3 weeks)' } }] }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Add proactive alerting (orca-alert-monitor skill)' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Implement recommendations engine' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Build self-service onboarding in Cortex UI' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Add 5 more pilot customers' } }], checked: false }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: 'Phase 3: Polish (ongoing)' } }] }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Performance optimization (caching, query optimization)' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Advanced analytics (predictive forecasting, anomaly detection)' } }], checked: false }
    },
    {
      object: 'block',
      type: 'to_do',
      to_do: { rich_text: [{ text: { content: 'Agent-to-agent features (compare performance across similar brands)' } }], checked: false }
    },
    {
      object: 'block',
      type: 'heading_1',
      heading_1: { rich_text: [{ text: { content: '5. Open Questions & Decisions' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: {
        rich_text: [
          { text: { content: 'Pricing model: ', annotations: { bold: true } } },
          { text: { content: 'Is the Cortex agent an add-on to ORCA ($X/mo), included in tiers, or usage-based?' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: {
        rich_text: [
          { text: { content: 'Data freshness: ', annotations: { bold: true } } },
          { text: { content: 'Should agents query live BigQuery (slower, always current) or cached aggregates (faster, may be stale)?' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: {
        rich_text: [
          { text: { content: 'Query complexity: ', annotations: { bold: true } } },
          { text: { content: 'Do we allow arbitrary SQL queries or pre-built report templates only?' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: {
        rich_text: [
          { text: { content: 'Multi-tenant isolation: ', annotations: { bold: true } } },
          { text: { content: 'One BigQuery dataset per customer (current) vs row-level security in shared dataset?' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: {
        rich_text: [
          { text: { content: 'Export permissions: ', annotations: { bold: true } } },
          { text: { content: 'Can agents write to any Notion/Google Drive, or only pre-authorized destinations?' } }
        ]
      }
    },
    {
      object: 'block',
      type: 'heading_1',
      heading_1: { rich_text: [{ text: { content: '6. Success Metrics' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Agent provisioned end-to-end in < 5 minutes' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'API response time < 2 seconds for 95th percentile queries' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Natural language query success rate > 80% (correctly interpreted)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Zero data leakage between customers (security audit)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Pilot customers report "magic" feeling (qualitative survey)' } }] }
    },
    {
      object: 'block',
      type: 'heading_1',
      heading_1: { rich_text: [{ text: { content: '7. Appendix: Tech Stack' } }] }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: 'New Components' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'ORCA Data API: Cloud Run (Node.js/Express or Python/FastAPI)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Shared Knowledge Base: GitHub repo (orca-knowledge-base)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Agent Skills: OpenClaw skills (orca-data-query, orca-insights-export)' } }] }
    },
    {
      object: 'block',
      type: 'heading_2',
      heading_2: { rich_text: [{ text: { content: 'Existing Leverage' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Cortex provisioning engine (DigitalOcean + OpenClaw deployment)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'BigQuery data pipeline (Airbyte → dbt → modeled tables)' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Supabase auth and customer management' } }] }
    },
    {
      object: 'block',
      type: 'bulleted_list_item',
      bulleted_list_item: { rich_text: [{ text: { content: 'Notion/Google integrations (gog skill already exists)' } }] }
    }
  ];

  // Add blocks in chunks (Notion has a 100 block limit per request)
  const chunkSize = 90;
  for (let i = 0; i < blocks.length; i += chunkSize) {
    const chunk = blocks.slice(i, i + chunkSize);
    const response = await fetch(`https://api.notion.com/v1/blocks/${page.id}/children`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28'
      },
      body: JSON.stringify({ children: chunk })
    });
    
    if (!response.ok) {
      const error = await response.json();
      console.error('Error adding blocks:', error);
      process.exit(1);
    }
    
    console.log(`Added blocks ${i + 1} to ${Math.min(i + chunkSize, blocks.length)}`);
  }

  console.log('Document complete!');
  console.log('URL: https://notion.so/' + page.id.replace(/-/g, ''));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
