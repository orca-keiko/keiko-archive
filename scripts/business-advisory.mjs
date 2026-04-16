/**
 * business-advisory.mjs
 *
 * Nightly Business Advisory Council — 8 specialist AI agents debate your
 * business data and return consolidated recommendations to Slack.
 *
 * Advisors:
 *   1. Financial Advisor      — revenue, burn, unit economics
 *   2. Marketing Advisor      — pipeline, outbound, content performance
 *   3. Growth Advisor         — acquisition, expansion, retention
 *   4. Product Advisor        — feature velocity, tech debt, roadmap health
 *   5. Operations Advisor     — team, infra reliability, process efficiency
 *   6. Customer Success       — customer health, churn signals, engagement
 *   7. Strategic Advisor      — competitive landscape, positioning, bets
 *   8. AI/Innovation Advisor  — AI capabilities to exploit, automation wins
 *
 * Data sources: email, GitHub, Linear, Supabase (Cortex), OpenClaw crons,
 *               memory API, ORCA knowledge base snippets.
 */

import { createClient } from '@supabase/supabase-js';
import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';

const SLACK_CHANNEL = 'C0AGV3W3LG1';
const WORKSPACE = '/home/keiko/.openclaw/workspace';

// ── 1. Load secrets ──────────────────────────────────────────────────────────

if (process.env.SUPABASE_SERVICE_KEY && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_KEY;
}
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const VAULT_SECRETS = ['ANTHROPIC_API_KEY', 'LINEAR_SECRET_TOKEN', 'GITHUB_TOKEN_PERSONAL'];
for (const name of VAULT_SECRETS) {
  const { data } = await supabase.rpc('get_secret', { secret_name: name });
  if (data) process.env[name] = data;
}

const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;
const LINEAR_TOKEN = process.env.LINEAR_SECRET_TOKEN;
const GH_TOKEN = process.env.GITHUB_TOKEN_PERSONAL;

// SLACK_BOT_TOKEN lives in openclaw.json (not in Vault)
let SLACK_TOKEN = process.env.SLACK_BOT_TOKEN;
if (!SLACK_TOKEN) {
  try {
    const { readFileSync: rfs } = await import('fs');
    const oclawCfg = JSON.parse(rfs('/home/keiko/.openclaw/openclaw.json', 'utf8'));
    SLACK_TOKEN = oclawCfg.channels?.slack?.botToken || oclawCfg.slack?.botToken;
  } catch {}
}

// ── 2. Gather data from all sources ─────────────────────────────────────────

console.log('[advisory] Gathering business data...');

function run(cmd, fallback = '') {
  try { return execSync(cmd, { encoding: 'utf8', timeout: 15000 }); }
  catch (e) { return fallback || `(error: ${e.message?.substring(0, 100)})`; }
}

async function fetchJson(url, headers = {}) {
  try {
    const r = await fetch(url, { headers });
    return await r.json();
  } catch (e) { return { error: e.message }; }
}

// --- Email: last 24h relevant emails ---
console.log('[advisory] Fetching email...');
const emailRaw = run(
  `gog gmail search 'in:inbox newer_than:1d' --account keiko@goorca.ai --max 20 --json 2>/dev/null`,
  '[]'
);
let emails = [];
try { emails = JSON.parse(emailRaw); } catch {}
if (!Array.isArray(emails)) emails = [];
const emailSummary = emails.length === 0
  ? '(no emails in last 24h)'
  : emails.slice(0, 15).map(e =>
    `• From: ${e.from || '?'} | Subject: ${e.subject || '?'} | Snippet: ${(e.snippet || '').substring(0, 100)}`
  ).join('\n');

// --- Calendar: next 3 days ---
console.log('[advisory] Fetching calendar...');
const calRaw = run(
  `gog calendar events primary --from today --to +3days --account keiko@goorca.ai --json 2>/dev/null`,
  '[]'
);
let calEvents = [];
try { calEvents = JSON.parse(calRaw); } catch {}
const calSummary = calEvents.length === 0
  ? '(no upcoming events)'
  : calEvents.slice(0, 10).map(e =>
    `• ${e.start?.dateTime || e.start?.date || '?'}: ${e.summary || '?'} ${e.attendees?.length ? `(${e.attendees.length} attendees)` : ''}`
  ).join('\n');

// --- GitHub: recent activity across key repos ---
console.log('[advisory] Fetching GitHub activity...');
const ghHeaders = { 'Authorization': `token ${GH_TOKEN}`, 'Accept': 'application/vnd.github.v3+json' };

const cortexCommits = await fetchJson('https://api.github.com/repos/ORCA-Analytics/cortex/commits?per_page=10', ghHeaders);
const cortexPRs = await fetchJson('https://api.github.com/repos/ORCA-Analytics/cortex/pulls?state=open&per_page=10', ghHeaders);
const cortexIssues = await fetchJson('https://api.github.com/repos/ORCA-Analytics/cortex/issues?state=open&per_page=10', ghHeaders);

const ghSummary = [
  `Cortex repo (ORCA-Analytics/cortex):`,
  Array.isArray(cortexCommits)
    ? `  Recent commits (${cortexCommits.length}): ${cortexCommits.slice(0, 5).map(c => `"${c.commit?.message?.split('\n')[0]}" by ${c.commit?.author?.name}`).join(', ')}`
    : `  (error fetching commits)`,
  `  Open PRs: ${Array.isArray(cortexPRs) ? cortexPRs.length : '?'} | Open Issues: ${Array.isArray(cortexIssues) ? cortexIssues.length : '?'}`,
  Array.isArray(cortexPRs) && cortexPRs.length > 0
    ? `  PRs: ${cortexPRs.map(pr => `#${pr.number} "${pr.title}" (${pr.user?.login})`).join(', ')}`
    : '',
].filter(Boolean).join('\n');

// --- Linear: open tickets ---
console.log('[advisory] Fetching Linear tickets...');
let linearSummary = '(Linear not available)';
if (LINEAR_TOKEN) {
  const linearResp = await fetch('https://api.linear.app/graphql', {
    method: 'POST',
    headers: { 'Authorization': LINEAR_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: `{
        issues(filter: { state: { type: { nin: ["completed", "cancelled"] } } }, first: 20, orderBy: updatedAt) {
          nodes { id title priority state { name } assignee { name } updatedAt estimate }
        }
      }`
    })
  });
  const linearData = await linearResp.json();
  const issues = linearData?.data?.issues?.nodes || [];
  if (issues.length > 0) {
    linearSummary = `${issues.length} open tickets:\n` + issues.map(i =>
      `• [${i.state?.name || '?'}] P${i.priority || '?'} "${i.title}" — ${i.assignee?.name || 'unassigned'}`
    ).join('\n');
  } else {
    linearSummary = '(no open Linear tickets)';
  }
}

// --- Supabase: Cortex product data ---
console.log('[advisory] Fetching Cortex data...');
let cortexSummary = '(Supabase not available)';
try {
  const { data: customers, error: custError } = await supabase
    .from('customers')
    .select('id, name, created_at, status')
    .order('created_at', { ascending: false })
    .limit(20);

  const { data: deployments, error: deplError } = await supabase
    .from('deployments')
    .select('id, customer_id, status, created_at, live_at')
    .order('created_at', { ascending: false })
    .limit(20);

  if (!custError && !deplError) {
    const activeDeployments = (deployments || []).filter(d => d.status === 'live').length;
    const pendingDeployments = (deployments || []).filter(d => d.status !== 'live' && d.status !== 'failed').length;
    cortexSummary = [
      `Total customers in DB: ${(customers || []).length}`,
      `Recent customers: ${(customers || []).slice(0, 5).map(c => c.name || c.id).join(', ')}`,
      `Total deployments: ${(deployments || []).length} | Live: ${activeDeployments} | Pending: ${pendingDeployments}`,
    ].join('\n');
  } else {
    cortexSummary = `(DB query error: ${custError?.message || deplError?.message})`;
  }
} catch (e) {
  cortexSummary = `(error: ${e.message})`;
}

// --- OpenClaw cron health ---
console.log('[advisory] Checking cron health...');
const cronJobsPath = '/home/keiko/.openclaw/cron/jobs.json';
let cronHealth = '(not available)';
if (existsSync(cronJobsPath)) {
  try {
    const jobs = JSON.parse(readFileSync(cronJobsPath, 'utf8'));
    const arr = Array.isArray(jobs) ? jobs : (jobs.jobs || []);
    cronHealth = arr.map(j => {
      const status = j.state?.lastStatus || 'never run';
      const errors = j.state?.consecutiveErrors || 0;
      return `• ${j.name}: ${status} (errors: ${errors}, enabled: ${j.enabled})`;
    }).join('\n');
  } catch {}
}

// --- Memory API: recent facts ---
console.log('[advisory] Searching memory...');
let memoryContext = '(not available)';
const MEMORY_API_URL = process.env.MEMORY_API_URL || 'http://localhost:8088';
const MEMORY_API_KEY = process.env.MEMORY_API_KEY;
if (MEMORY_API_KEY) {
  try {
    const memResp = await fetch(`${MEMORY_API_URL}/v1/facts/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': MEMORY_API_KEY },
      body: JSON.stringify({ query: 'ORCA business status customers revenue projects priorities', limit: 10 })
    });
    const memData = await memResp.json();
    if (memData.results?.length) {
      memoryContext = memData.results.map(r => `• [${r.tier}] ${r.content}`).join('\n');
    }
  } catch (e) {
    memoryContext = `(error: ${e.message})`;
  }
}

// --- Today's date / context ---
const dateStr = new Date().toLocaleDateString('en-US', {
  timeZone: 'America/Chicago', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
});

// ── 2b. Research Layer — Nitter RSS + DuckDuckGo web search ─────────────────

console.log('[advisory] Running external research layer...');

// Nitter RSS — search public Nitter instances for relevant DTC/AI/Shopify discussion
const NITTER_INSTANCES = [
  'nitter.poast.org',
  'nitter.privacydev.net',
  'nitter.cz',
  'nitter.1d4.us',
];

async function searchNitter(query, maxTweets = 5) {
  const encoded = encodeURIComponent(query);
  for (const instance of NITTER_INSTANCES) {
    try {
      const resp = await fetch(
        `https://${instance}/search/rss?q=${encoded}&f=tweets`,
        { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; keiko-agent/1.0)' }, signal: AbortSignal.timeout(8000) }
      );
      if (!resp.ok) continue;
      const xml = await resp.text();
      // Simple XML parse — extract <title> and <description> from <item> blocks
      const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
      return items.slice(0, maxTweets).map(item => {
        const title = (item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/) || item.match(/<title>(.*?)<\/title>/))?.[1] || '';
        const desc = (item.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>/) || item.match(/<description>(.*?)<\/description>/))?.[1] || '';
        return (title || desc).replace(/<[^>]+>/g, '').substring(0, 200);
      }).filter(Boolean);
    } catch {}
  }
  return [];
}

// DuckDuckGo Instant Answer for a topic
async function ddgSearch(query) {
  try {
    const encoded = encodeURIComponent(query);
    const resp = await fetch(
      `https://api.duckduckgo.com/?q=${encoded}&format=json&no_html=1&skip_disambig=1`,
      { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; keiko-agent/1.0)' }, signal: AbortSignal.timeout(8000) }
    );
    const data = await resp.json();
    const abstract = data.AbstractText || '';
    const related = (data.RelatedTopics || []).slice(0, 3).map(t => t.Text).filter(Boolean).join(' | ');
    return [abstract, related].filter(Boolean).join('\n').substring(0, 500) || null;
  } catch { return null; }
}

// Research queries — topics relevant to ORCA's business
const researchQueries = [
  { q: 'DTC ecommerce analytics AI 2026', label: 'DTC analytics trends' },
  { q: 'Shopify brand marketing data 2026', label: 'Shopify brand marketing' },
  { q: 'AI marketing analytics startup growth', label: 'AI marketing analytics' },
];

const [twitterResults, webResults] = await Promise.all([
  Promise.all(researchQueries.slice(0, 2).map(async ({ q, label }) => {
    const tweets = await searchNitter(q, 4);
    return tweets.length > 0 ? `### ${label}\n${tweets.map(t => `• ${t}`).join('\n')}` : null;
  })).then(r => r.filter(Boolean)),
  Promise.all(researchQueries.map(async ({ q, label }) => {
    const result = await ddgSearch(q);
    return result ? `### ${label}\n${result}` : null;
  })).then(r => r.filter(Boolean)),
]);

const externalResearch = [
  twitterResults.length > 0 ? `## X/Twitter — What's Being Discussed\n${twitterResults.join('\n\n')}` : '',
  webResults.length > 0 ? `## Web Research — Market Context\n${webResults.join('\n\n')}` : '',
].filter(Boolean).join('\n\n');

if (externalResearch) {
  console.log(`[advisory] Research: ${twitterResults.length} Twitter results, ${webResults.length} web results`);
} else {
  console.log('[advisory] Research: no external results retrieved');
}

// ── 3. Assemble the business brief ───────────────────────────────────────────

const brief = `=== ORCA Business Advisory Brief ===
Date: ${dateStr}
Company: ORCA — AI analytics platform for DTC/e-commerce brands ($1M-$100M ARR Shopify stores)
Team: Nate (CPO/co-founder), Daniel (CEO/co-founder), Francis (dev contractor), Dustin/Ballpark (design)
Sister agency: DTCo (dtco.digital) — ORCA dogfoods through DTCo

--- Email Activity (last 24h) ---
${emailSummary.substring(0, 1500)}

--- Upcoming Calendar ---
${calSummary.substring(0, 500)}

--- GitHub Activity ---
${ghSummary.substring(0, 1500)}

--- Linear (Open Tickets) ---
${linearSummary.substring(0, 1000)}

--- Cortex Product Data ---
${cortexSummary.substring(0, 500)}

--- Automation Health (Cron Jobs) ---
${cronHealth.substring(0, 500)}

--- Recent Memory Context ---
${memoryContext.substring(0, 1500)}

=== INTERNAL DATA END ===
${externalResearch ? `\n--- External Research (X/Twitter + Web) ---\n${externalResearch}\n--- END EXTERNAL RESEARCH ---` : ''}

=== END BRIEF ===`;

// ── 4. 8-expert parallel analysis ────────────────────────────────────────────

console.log('[advisory] Running 8-expert parallel analysis...');

const advisors = [
  {
    name: 'Financial Advisor',
    emoji: '💰',
    focus: 'revenue momentum, cash allocation, unit economics, and financial risk. Look for signals in customer counts, pipeline activity, contractor burn. What does the financial picture say? What should Nate prioritize for cash efficiency?',
  },
  {
    name: 'Marketing Advisor',
    emoji: '📣',
    focus: 'pipeline generation, outbound activity, content output, and brand visibility. Are they getting attention? What marketing moves would create the most leverage right now?',
  },
  {
    name: 'Growth Advisor',
    emoji: '📈',
    focus: 'customer acquisition, net revenue retention, expansion opportunities, and churn prevention. Where is growth coming from? What should be accelerated? What signals suggest risk?',
  },
  {
    name: 'Product Advisor',
    emoji: '🛠️',
    focus: 'product development velocity, technical debt, backlog prioritization, and feature quality. Are they building the right things? Is technical debt accumulating? What product bets are highest leverage?',
  },
  {
    name: 'Operations Advisor',
    emoji: '⚙️',
    focus: 'team capacity, infrastructure reliability, process efficiency, and operational risk. Is the team operating well? What operational gaps could hurt them? What should be systemized?',
  },
  {
    name: 'Customer Success Advisor',
    emoji: '🤝',
    focus: 'customer health, engagement signals, retention risk, and expansion potential. Which customers need attention? Are there early churn signals? How could onboarding and activation improve?',
  },
  {
    name: 'Strategic Advisor',
    emoji: '🧭',
    focus: 'market positioning, competitive dynamics, strategic priorities, and big bets. What macro trends matter? What is ORCA uniquely positioned to win? What strategic moves would compound over time?',
  },
  {
    name: 'AI/Innovation Advisor',
    emoji: '🤖',
    focus: 'AI capabilities, automation opportunities, and workflow innovations. What AI/automation wins are being left on the table? How could the Keiko AI CoS system be leveraged more? What new AI tools or approaches should ORCA test?',
  },
];

async function callHaikuAdvisor(advisor) {
  const systemPrompt = `You are a ${advisor.name} giving sharp, opinionated business advice to Nate Chambers, co-founder of ORCA.
Your focus: ${advisor.focus}

Review the business brief and give 3-4 bullet points of your most important observations and recommendations.
Be specific and opinionated. No fluff. This is a nightly council — Nate needs actionable intelligence.
Start with your most important finding. Keep it under 250 words.`;

  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': ANTHROPIC_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 500,
      system: systemPrompt,
      messages: [{ role: 'user', content: brief }],
    }),
  });
  const data = await resp.json();
  if (data.error) return `[Error: ${JSON.stringify(data.error)}]`;
  return data.content[0].text;
}

const advisorOutputs = await Promise.all(
  advisors.map(async (advisor) => {
    try {
      const analysis = await callHaikuAdvisor(advisor);
      return { ...advisor, analysis };
    } catch (err) {
      return { ...advisor, analysis: `[Error: ${err.message}]` };
    }
  })
);

// ── 5. Sonnet synthesizes the council debate ──────────────────────────────────

console.log('[advisory] Synthesizing council debate with Sonnet...');

const councilDebate = advisorOutputs.map(a =>
  `## ${a.emoji} ${a.name}\n${a.analysis}`
).join('\n\n---\n\n');

const synthPrompt = `You are chairing the ORCA Business Advisory Council. 8 specialist advisors have just reviewed ORCA's business data AND external market research (X/Twitter discussion + web context), all provided below.
Your job: synthesize their input into a sharp, actionable nightly briefing for Nate Chambers.

Where external research shows what competitors, the market, or the community is talking about, call that out — it may reveal opportunities or threats the internal data doesn't show.
The council has been "debating" — note where advisors agree (consensus = higher priority) and where they conflict (flag the tension for Nate to decide).

Format EXACTLY as follows:

*🏆 Council Consensus: Top 3 Priorities for This Week*
1. [Most important — consensus item, why it matters, specific action]
2. [Second priority]
3. [Third priority]

*⚡ Quick Wins (do this week, low effort)*
• [Specific quick win #1]
• [Specific quick win #2]

*⚠️ Watch Items (not urgent, but monitor)*
• [Risk or trend to watch]
• [Second watch item]

*🔥 Council Tensions (advisors disagree — Nate decides)*
• [Tension #1: what the disagreement is, what each side says]

*💡 One Bold Move*
[The single highest-leverage thing ORCA could do this month that no advisor explicitly recommended but the data implies]

Keep it under 500 words. Specific. Opinionated. No hedge-everything language.

Council input:
${councilDebate}`;

const synthResp = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'x-api-key': ANTHROPIC_KEY,
    'anthropic-version': '2023-06-01',
    'content-type': 'application/json',
  },
  body: JSON.stringify({
    model: 'claude-sonnet-4-6',
    max_tokens: 1200,
    messages: [{ role: 'user', content: synthPrompt }],
  }),
});

const synthData = await synthResp.json();
if (synthData.error) throw new Error(`Sonnet error: ${JSON.stringify(synthData.error)}`);
const synthesis = synthData.content[0].text;

// ── 6. Post to Slack ─────────────────────────────────────────────────────────

console.log('[advisory] Posting to Slack...');

const slackBody = `💼 *Business Advisory Council — ${dateStr}*
_8 AI specialists reviewed email, GitHub, Linear, Cortex data, and business context_

${synthesis}`;

const slackResp = await fetch('https://slack.com/api/chat.postMessage', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${SLACK_TOKEN}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    channel: SLACK_CHANNEL,
    text: slackBody,
    mrkdwn: true,
  }),
});

const slackData = await slackResp.json();
if (!slackData.ok) throw new Error(`Slack error: ${slackData.error}`);

console.log('[advisory] ✅ Business advisory council report posted to #nate-keiko');
console.log('RESULT_STATUS=ok');
console.log('RESULT_MESSAGE=Business advisory council report delivered');
