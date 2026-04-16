/**
 * security-council.mjs
 *
 * Nightly Security Council — runs at 3am CT while Nate sleeps.
 * 
 * 4 AI security experts review the codebase, commit history, and logs:
 *   1. Offensive Security   — attacker mindset, exploit surface
 *   2. Defensive Security   — access controls, monitoring, hardening
 *   3. Data Privacy         — data handling, exposure, compliance posture
 *   4. Operational Realism  — what actually matters vs. theoretical risk
 *
 * Sonnet 4.6 synthesizes findings into a structured report.
 * Report posted to Slack #nate-keiko.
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

for (const name of ['ANTHROPIC_API_KEY']) {
  const { data } = await supabase.rpc('get_secret', { secret_name: name });
  if (data) process.env[name] = data;
}

const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;

// SLACK_BOT_TOKEN lives in openclaw.json (not in Vault)
let SLACK_TOKEN = process.env.SLACK_BOT_TOKEN;
if (!SLACK_TOKEN) {
  try {
    const oclawCfg = JSON.parse(readFileSync('/home/keiko/.openclaw/openclaw.json', 'utf8'));
    SLACK_TOKEN = oclawCfg.channels?.slack?.botToken || oclawCfg.slack?.botToken;
  } catch {}
}

// ── 2. Gather intelligence ───────────────────────────────────────────────────

console.log('[security] Gathering intelligence...');

function run(cmd, fallback = '') {
  try { return execSync(cmd, { encoding: 'utf8', timeout: 15000 }); }
  catch { return fallback; }
}

// Recent git commits (last 72h) — messages + files changed, no diffs
const gitLog = run(
  `git -C ${WORKSPACE} log --since="72 hours ago" --name-only --pretty=format:"commit %H%nauthor: %an <%ae>%ndate: %ad%nmessage: %s%n%nfiles changed:" --date=short 2>&1 | head -200`,
  '(no recent commits)'
);

// Uncommitted changes
const gitStatus = run(`git -C ${WORKSPACE} status --short 2>&1 | head -30`, '(clean)');

// Bootstrap / secrets loading (structure, not values)
let secretsConfig = '(not found)';
const secretsPath = `${WORKSPACE}/bootstrap/load-secrets.mjs`;
if (existsSync(secretsPath)) {
  const raw = readFileSync(secretsPath, 'utf8');
  // Extract SECRETS array only — skip actual logic
  const match = raw.match(/const SECRETS\s*=\s*\[([\s\S]*?)\]/);
  secretsConfig = match ? `SECRETS = [${match[1]}]` : '(could not parse)';
}

// Bland webhook server (summarize structure)
let blandServer = '(not found)';
const blandPath = '/opt/bland-webhook/server.js';
if (existsSync(blandPath)) {
  const raw = readFileSync(blandPath, 'utf8');
  blandServer = raw.substring(0, 3000);
}

// Memory API (key security surface)
let memoryApi = '(not found)';
const memoryPath = '/home/keiko/orca-memory-api/app.py';
if (existsSync(memoryPath)) {
  const raw = readFileSync(memoryPath, 'utf8');
  memoryApi = raw.substring(0, 3000);
}

// OpenClaw config (redacted)
let oclawConfig = '(not found)';
const oclawConfigPath = '/home/keiko/.openclaw/openclaw.json';
if (existsSync(oclawConfigPath)) {
  try {
    const raw = JSON.parse(readFileSync(oclawConfigPath, 'utf8'));
    // Remove any token/secret fields before including
    const redact = (obj, depth = 0) => {
      if (depth > 5) return '[...]';
      if (typeof obj !== 'object' || obj === null) return obj;
      const out = {};
      for (const [k, v] of Object.entries(obj)) {
        const lower = k.toLowerCase();
        if (lower.includes('token') || lower.includes('secret') || lower.includes('password') || lower.includes('key') || lower.includes('webhook')) {
          out[k] = '[REDACTED]';
        } else {
          out[k] = redact(v, depth + 1);
        }
      }
      return out;
    };
    oclawConfig = JSON.stringify(redact(raw), null, 2).substring(0, 2000);
  } catch { oclawConfig = '(parse error)'; }
}

// Error logs from openclaw
let errorLogs = '(none)';
const logsDir = '/home/keiko/.openclaw/logs';
if (existsSync(logsDir)) {
  const entries = run(`ls -t ${logsDir}/ | head -5`).trim().split('\n').filter(Boolean);
  const logBits = [];
  for (const f of entries.slice(0, 3)) {
    const fp = `${logsDir}/${f}`;
    try {
      const content = readFileSync(fp, 'utf8');
      // Only grab error/warning lines
      const errorLines = content.split('\n')
        .filter(l => l.match(/error|warn|fail|exception/i))
        .slice(-20)
        .join('\n');
      if (errorLines.trim()) logBits.push(`[${f}]\n${errorLines}`);
    } catch {}
  }
  if (logBits.length) errorLogs = logBits.join('\n\n');
}

// Cron config (job names + schedules, not payloads)
let cronSummary = '(not found)';
const cronJobsPath = '/home/keiko/.openclaw/cron/jobs.json';
if (existsSync(cronJobsPath)) {
  try {
    const jobs = JSON.parse(readFileSync(cronJobsPath, 'utf8'));
    const arr = Array.isArray(jobs) ? jobs : (jobs.jobs || []);
    cronSummary = arr.map(j => `- ${j.name} | ${j.schedule?.expr || j.schedule?.kind} | enabled=${j.enabled}`).join('\n');
  } catch {}
}

// Environment variables (names only, no values)
const envVarNames = run('cat /etc/environment | grep -oP "^[^=]+"', '(could not list)').trim();

// Network exposure
const listeningPorts = run('ss -tlnp 2>/dev/null | head -30 || netstat -tlnp 2>/dev/null | head -30', '(not available)');

// Skills directory (what's installed — attack surface awareness)
const skillsList = run(`ls ${WORKSPACE}/skills/ 2>/dev/null`, '(not available)');

// ── 3. Build intelligence brief ──────────────────────────────────────────────

const brief = `=== ORCA/Keiko Security Review Brief ===
Date: ${new Date().toISOString()}
Server: ubuntu droplet (orca-openclaw-keiko), DigitalOcean NYC3

--- Recent Git Commits (workspace repo, last 72h) ---
${gitLog.substring(0, 3000)}

--- Uncommitted Changes ---
${gitStatus}

--- Secrets Configuration (names only, no values) ---
${secretsConfig}

--- Environment Variables (names only) ---
${envVarNames.substring(0, 500)}

--- Listening Ports ---
${listeningPorts.substring(0, 500)}

--- OpenClaw Config (redacted) ---
${oclawConfig}

--- Cron Jobs ---
${cronSummary}

--- Installed Skills ---
${skillsList}

--- Bland Webhook Server (first 3000 chars) ---
${blandServer.substring(0, 3000)}

--- Memory API App.py (first 3000 chars) ---
${memoryApi.substring(0, 3000)}

--- Error Logs (error/warn lines only) ---
${errorLogs.substring(0, 2000)}

=== END BRIEF ===`;

// ── 4. 4-expert parallel review ──────────────────────────────────────────────

console.log('[security] Running 4-expert parallel review...');

const experts = [
  {
    name: 'Offensive Security',
    emoji: '⚔️',
    persona: `You are an offensive security expert — think like an attacker. Review the provided system intelligence for exploitable vulnerabilities, attack vectors, privilege escalation paths, and weak points an adversary could leverage. Be specific and actionable. Flag the 3 highest-severity issues first.`,
  },
  {
    name: 'Defensive Security',
    emoji: '🛡️',
    persona: `You are a defensive security expert. Review the provided system intelligence for gaps in access controls, secrets management, monitoring/alerting, authentication, authorization, patching, and incident response readiness. Flag what's missing and what's working well.`,
  },
  {
    name: 'Data Privacy',
    emoji: '🔒',
    persona: `You are a data privacy and compliance expert. Review the provided system intelligence for risks around sensitive data exposure, PII handling, API key management, inter-service trust, and compliance posture (GDPR, CCPA for customer data context). What customer or business data is at risk?`,
  },
  {
    name: 'Operational Realism',
    emoji: '🎯',
    persona: `You are a pragmatic security advisor. Your job is to cut through theoretical concerns and assess what risks are ACTUALLY likely to materialize given this is a small startup (ORCA, ~5 people, a few hundred thousand in ARR). Prioritize by likelihood × impact. Tell me what to fix NOW vs. what to defer. Be direct and opinionated.`,
  },
];

async function callHaiku(systemPrompt, userContent) {
  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': ANTHROPIC_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 1200,
      system: systemPrompt,
      messages: [{ role: 'user', content: userContent }],
    }),
  });
  const data = await resp.json();
  if (data.error) throw new Error(`Haiku error: ${JSON.stringify(data.error)}`);
  return data.content[0].text;
}

// Run all 4 experts in parallel
const expertReviews = await Promise.all(
  experts.map(async (expert) => {
    try {
      const review = await callHaiku(expert.persona, brief);
      return { ...expert, review };
    } catch (err) {
      return { ...expert, review: `[Error: ${err.message}]` };
    }
  })
);

// ── 5. Synthesize with Sonnet ────────────────────────────────────────────────

console.log('[security] Synthesizing with Sonnet...');

const expertContext = expertReviews.map(e =>
  `## ${e.emoji} ${e.name}\n${e.review}`
).join('\n\n---\n\n');

const synthesisPrompt = `You are the security council chair for ORCA, a small DTC analytics startup. 
Four expert advisors have reviewed the system and provided their findings (below).
Synthesize their input into a concise nightly security briefing.

Format your output EXACTLY as follows:

**Overall Risk Level:** [🟢 Low / 🟡 Medium / 🔴 High]

**Top 3 Action Items (prioritized):**
1. [Most urgent item — what to do + why]
2. [Second item]
3. [Third item]

**Notable Findings:**
• [Key finding from offensive expert]
• [Key finding from defensive expert]
• [Key finding from privacy expert]

**Operational Notes:**
[1-2 sentences from the realism expert on what actually matters this week]

**Council Consensus:**
[2-3 sentence summary of the night's overall security posture]

Keep it under 400 words total. No fluff — this goes to a founder at 3am.

Expert Reviews:
${expertContext}`;

const synthesis = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'x-api-key': ANTHROPIC_KEY,
    'anthropic-version': '2023-06-01',
    'content-type': 'application/json',
  },
  body: JSON.stringify({
    model: 'claude-sonnet-4-6',
    max_tokens: 1000,
    messages: [{ role: 'user', content: synthesisPrompt }],
  }),
});

const synthesisData = await synthesis.json();
if (synthesisData.error) throw new Error(`Sonnet error: ${JSON.stringify(synthesisData.error)}`);
const report = synthesisData.content[0].text;

// ── 6. Post to Slack ─────────────────────────────────────────────────────────

console.log('[security] Posting to Slack...');

const dateStr = new Date().toLocaleDateString('en-US', { timeZone: 'America/Chicago', weekday: 'long', month: 'long', day: 'numeric' });
const slackMessage = `🛡️ *Nightly Security Council — ${dateStr}*
_4 AI experts reviewed the codebase, commit history, config, and logs_

${report}`;

const slackResp = await fetch('https://slack.com/api/chat.postMessage', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${SLACK_TOKEN}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    channel: SLACK_CHANNEL,
    text: slackMessage,
    mrkdwn: true,
  }),
});
const slackData = await slackResp.json();
if (!slackData.ok) throw new Error(`Slack error: ${slackData.error}`);

console.log('[security] ✅ Report posted to #nate-keiko');
console.log(`RESULT_STATUS=ok`);
console.log(`RESULT_MESSAGE=Security council report delivered`);
