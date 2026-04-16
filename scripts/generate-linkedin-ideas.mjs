/**
 * generate-linkedin-ideas.mjs
 * 
 * Nightly LinkedIn content generation pipeline:
 * 1. Load secrets from Supabase Vault
 * 2. Fetch today's Granola meeting notes from Nate's personal Notion
 * 3. Extract key topics → QMD knowledge base search + web research (RESEARCH LAYER)
 * 4. Fetch Leadership & Operating Lens
 * 5. Call Claude to generate 5 LinkedIn post ideas (research-enriched)
 * 6. Create a "Nate's Writing — [date]" page in ORCA Notion workspace
 * 7. Post the link to Slack #nate-keiko
 * 
 * Usage:
 *   node generate-linkedin-ideas.mjs              # Normal run
 *   node generate-linkedin-ideas.mjs --dry-run    # Validate setup without creating
 *   node generate-linkedin-ideas.mjs --date YYYY-MM-DD  # Process specific date
 * 
 * Run from: /home/keiko/.openclaw/workspace/scripts/
 *   cd /home/keiko/.openclaw/workspace/scripts && node generate-linkedin-ideas.mjs
 */

import { createClient } from '@supabase/supabase-js';
import { logRun } from '../crons/run-logger.mjs';

// ── Configuration & Flags ───────────────────────────────────────────────────

const DRY_RUN = process.argv.includes('--dry-run');
const dateArgIdx = process.argv.indexOf('--date');

if (DRY_RUN) {
  console.log('[linkedin] 🔍 DRY RUN MODE — validating setup without making changes...\n');
}

const startTime = Date.now();
let runResult = 'success';
let runDetails = {};

// ── 1. Load secrets ─────────────────────────────────────────────────────────

if (process.env.SUPABASE_SERVICE_KEY && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_KEY;
}

let supabase;
try {
  supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
} catch (e) {
  console.error('[linkedin] ❌ Failed to connect to Supabase:', e.message);
  logRun({
    job: 'linkedin-ideas-nightly',
    result: 'error',
    durationMs: Date.now() - startTime,
    error: 'Supabase connection failed: ' + e.message
  });
  process.exit(1);
}

const SECRETS = [
  'NOTION_SECRET_TOKEN_NATE',
  'NOTION_SECRET_TOKEN_ORCA',
  'ANTHROPIC_API_KEY',
];

for (const name of SECRETS) {
  const { data, error } = await supabase.rpc('get_secret', { secret_name: name });
  if (data) {
    process.env[name] = data;
    if (DRY_RUN) console.log(`[linkedin] ✓ Loaded secret: ${name}`);
  } else {
    console.warn(`[warn] Could not load ${name}: ${error?.message}`);
    if (DRY_RUN) {
      logRun({
        job: 'linkedin-ideas-nightly',
        result: 'error',
        durationMs: Date.now() - startTime,
        error: `Failed to load secret: ${name}`
      });
      process.exit(1);
    }
  }
}

const NATE_TOKEN = process.env.NOTION_SECRET_TOKEN_NATE;
const ORCA_TOKEN = process.env.NOTION_SECRET_TOKEN_ORCA;
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;

const NOTION_VERSION = '2022-06-28';
const OPERATING_LENS_ID = '306326d8-c579-8108-adbd-c2fea6e8f9d3';
const LINKEDIN_PARENT_PAGE_ID = '29c2b805-5c18-800c-b22d-c6a7790ec0a1';

// ── 2. Notion helpers ────────────────────────────────────────────────────────

function nateHeaders() {
  return { 'Authorization': `Bearer ${NATE_TOKEN}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' };
}
function orcaHeaders() {
  return { 'Authorization': `Bearer ${ORCA_TOKEN}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' };
}

async function getBlockText(id, token) {
  const headers = { 'Authorization': `Bearer ${token}`, 'Notion-Version': NOTION_VERSION };
  const resp = await fetch(`https://api.notion.com/v1/blocks/${id}/children?page_size=100`, { headers });
  const data = await resp.json();
  if (!data.results) return '';
  return data.results.map(b => {
    const textArr = b[b.type]?.rich_text || [];
    return textArr.map(t => t.plain_text).join('');
  }).filter(Boolean).join('\n');
}

async function getPageTitle(id, token) {
  const headers = { 'Authorization': `Bearer ${token}`, 'Notion-Version': NOTION_VERSION };
  const resp = await fetch(`https://api.notion.com/v1/pages/${id}`, { headers });
  const data = await resp.json();
  const titleArr = data.properties?.title?.title || [];
  return titleArr.map(t => t.plain_text).join('') || '(untitled)';
}

// ── 3. Fetch today's meeting notes ───────────────────────────────────────────

// Helper: convert any UTC ISO string (or now) to YYYY-MM-DD in Central Time
function toCTDate(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  return d.toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }); // en-CA → YYYY-MM-DD
}

const today = dateArgIdx !== -1 ? process.argv[dateArgIdx + 1] : toCTDate();

console.log(`[linkedin] Fetching meeting notes for ${today} (Central Time)...`);

if (DRY_RUN) {
  console.log('[linkedin] DRY RUN: Would search Nate\'s Notion for pages edited today');
}

// Search all pages in Nate's personal Notion
let allPages = [];
let cursor = undefined;

try {
  do {
    if (DRY_RUN) break; // Skip actual fetch in dry-run
    
    const resp = await fetch('https://api.notion.com/v1/search', {
      method: 'POST',
      headers: nateHeaders(),
      body: JSON.stringify({ page_size: 100, start_cursor: cursor })
    });
    const data = await resp.json();
    if (!data.results) break;
    allPages.push(...data.results);
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);
} catch (e) {
  console.error('[linkedin] ❌ Failed to fetch from Notion:', e.message);
  logRun({
    job: 'linkedin-ideas-nightly',
    result: 'error',
    durationMs: Date.now() - startTime,
    error: 'Notion fetch failed: ' + e.message
  });
  process.exit(1);
}

// Filter pages last edited on `today` in Central Time
const todayPages = allPages.filter(p => p.last_edited_time && toCTDate(p.last_edited_time) === today);
console.log(`[linkedin] Found ${todayPages.length} pages edited today.`);

if (todayPages.length === 0) {
  console.log('[linkedin] No meeting notes found for today. Skipping.');
  logRun({
    job: 'linkedin-ideas-nightly',
    result: 'no_work',
    durationMs: Date.now() - startTime,
    details: { reason: 'no_meeting_notes', date: today }
  });
  process.exit(0);
}

// Fetch content for each page
const meetingNotes = [];
for (const page of todayPages) {
  if (DRY_RUN) continue; // Skip in dry-run
  
  const title = await getPageTitle(page.id, NATE_TOKEN);
  const content = await getBlockText(page.id, NATE_TOKEN);
  if (content.trim().length > 50) {
    meetingNotes.push({ title, content: content.substring(0, 2000) });
  }
}

if (DRY_RUN) {
  console.log('[linkedin] DRY RUN: Would fetch content from each page');
  console.log('[linkedin] ✓ All validations passed. Job is properly configured.');
  logRun({
    job: 'linkedin-ideas-nightly',
    result: 'success',
    durationMs: Date.now() - startTime,
    details: { dryRun: true, pagesFound: todayPages.length }
  });
  process.exit(0);
}

if (meetingNotes.length === 0) {
  console.log('[linkedin] Pages found but no substantive content. Skipping.');
  logRun({
    job: 'linkedin-ideas-nightly',
    result: 'no_work',
    durationMs: Date.now() - startTime,
    details: { reason: 'no_substantive_content', date: today, pagesChecked: todayPages.length }
  });
  process.exit(0);
}

console.log(`[linkedin] Got content from ${meetingNotes.length} meeting notes.`);

// ── 3b. Research Enrichment ─────────────────────────────────────────────────

console.log('[linkedin] Running research enrichment...');

// Extract key topics from meeting notes using Haiku
const topicsResp = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: { 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
  body: JSON.stringify({
    model: 'claude-haiku-4-5',
    max_tokens: 300,
    messages: [{
      role: 'user',
      content: `From these meeting notes, extract 3-5 key topics that would make interesting LinkedIn posts for a DTC analytics founder. Return ONLY a JSON array of short topic strings, e.g. ["topic1","topic2"]. Notes:

${meetingNotes.map(n => n.content.substring(0, 500)).join('\n\n')}`
    }]
  })
});
const topicsData = await topicsResp.json();
let topics = [];
try {
  const raw = topicsData.content?.[0]?.text || '[]';
  const match = raw.match(/\[.*\]/s);
  topics = match ? JSON.parse(match[0]) : [];
} catch {}
console.log('[linkedin] Topics extracted:', topics);

// QMD knowledge base search for each topic
const QMD_CONFIG = '/home/keiko/.config/qmd-keiko';
const { execSync } = await import('child_process');

const kbResults = [];
for (const topic of topics.slice(0, 3)) {
  try {
    const output = execSync(
      `QMD_CONFIG_DIR=${QMD_CONFIG} qmd search "${topic.replace(/"/g, '')}" 2>/dev/null | head -50`,
      { encoding: 'utf8', timeout: 10000 }
    );
    const snippets = output.split('\n')
      .filter(l => l.startsWith('@@') || (l.trim() && !l.startsWith('qmd://') && !l.startsWith('Title:') && !l.startsWith('Context:') && !l.startsWith('Score:')))
      .join('\n')
      .substring(0, 600);
    if (snippets.trim()) kbResults.push({ topic, content: snippets });
  } catch {}
}
console.log(`[linkedin] KB results: ${kbResults.length} topics matched`);

// DuckDuckGo Instant Answer API for additional context
const webResults = [];
for (const topic of topics.slice(0, 2)) {
  try {
    const encoded = encodeURIComponent(`DTC ecommerce ${topic}`);
    const resp = await fetch(
      `https://api.duckduckgo.com/?q=${encoded}&format=json&no_html=1&skip_disambig=1`,
      { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; keiko-agent/1.0)' }, signal: AbortSignal.timeout(8000) }
    );
    const data = await resp.json();
    const abstract = data.AbstractText || '';
    const relatedTopics = (data.RelatedTopics || [])
      .slice(0, 3)
      .map(t => t.Text)
      .filter(Boolean)
      .join(' | ');
    const combined = [abstract, relatedTopics].filter(Boolean).join('\n');
    if (combined.trim().length > 30) webResults.push({ topic, content: combined.substring(0, 400) });
  } catch {}
}
console.log(`[linkedin] Web results: ${webResults.length} topics researched`);

// Nitter RSS — see what's being discussed on X/Twitter about these topics
const NITTER_INSTANCES = [
  'nitter.poast.org',
  'nitter.privacydev.net',
  'nitter.cz',
  'nitter.1d4.us',
];

async function searchNitter(query, maxTweets = 4) {
  const encoded = encodeURIComponent(query);
  for (const instance of NITTER_INSTANCES) {
    try {
      const resp = await fetch(
        `https://${instance}/search/rss?q=${encoded}&f=tweets`,
        { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; keiko-agent/1.0)' }, signal: AbortSignal.timeout(8000) }
      );
      if (!resp.ok) continue;
      const xml = await resp.text();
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

const twitterResults = [];
for (const topic of topics.slice(0, 2)) {
  const tweets = await searchNitter(`${topic} DTC ecommerce`, 3);
  if (tweets.length > 0) twitterResults.push({ topic, tweets });
}
console.log(`[linkedin] Twitter/X results: ${twitterResults.length} topics found`);

const researchContext = [
  kbResults.length > 0 ? `## Knowledge Base Context\n${kbResults.map(r => `### ${r.topic}\n${r.content}`).join('\n\n')}` : '',
  webResults.length > 0 ? `## Web Research\n${webResults.map(r => `### ${r.topic}\n${r.content}`).join('\n\n')}` : '',
  twitterResults.length > 0 ? `## X/Twitter — What People Are Saying\n${twitterResults.map(r => `### ${r.topic}\n${r.tweets.map(t => `• ${t}`).join('\n')}`).join('\n\n')}` : '',
].filter(Boolean).join('\n\n');

// ── 4. Fetch operating lens ──────────────────────────────────────────────────

console.log('[linkedin] Fetching operating lens...');
const lensContent = await getBlockText(OPERATING_LENS_ID, NATE_TOKEN);

// ── 5. Generate LinkedIn ideas via Claude ────────────────────────────────────

console.log('[linkedin] Calling Claude to generate LinkedIn post ideas...');

const meetingContext = meetingNotes.map((n, i) =>
  `--- Meeting ${i + 1}: ${n.title} ---\n${n.content}`
).join('\n\n');

const prompt = `You are a content strategist for Nate Chambers, co-founder & CPO at ORCA (AI analytics platform for DTC/e-commerce brands).

Below is Nate's Leadership & Operating Lens — use this as the filter for all content. Every post should sound like him, reflect his values, and serve his audience.

<operating_lens>
${lensContent.substring(0, 4000)}
</operating_lens>

Today's meeting notes:

<meeting_notes>
${meetingContext}
</meeting_notes>
${researchContext ? `\nResearch enrichment (knowledge base + web context to make posts more specific and credible):

<research>
${researchContext.substring(0, 3000)}
</research>

Use the research context to add specific data points, relevant industry context, and sharper angles. Don't just paraphrase the research — let it inform the post's hook and proof points.\n` : ''}
Generate exactly 5 LinkedIn post ideas. For each post:
1. Write the full post draft (not just an idea — write the actual post, ready to publish or lightly edit)
2. Keep Nate's voice: direct, systems-thinker, anti-hype, real founder energy
3. Posts should be 150-300 words, use line breaks and arrows (→) for lists
4. Start with a strong hook (first line that stops the scroll)
5. End with a clear takeaway or call to action
${researchContext ? '6. Where research supports it, include a specific stat, customer example, or industry reference that most LinkedIn posts would miss' : ''}

Format each post as:
## Post [N]: [Title]
**Source:** [which meeting it came from + 1-line context]
**Lens tie:** [which principle from the operating lens this connects to]
${researchContext ? '**Research used:** [what from the knowledge base or web research informed this post]\n' : ''}
[Full post draft]

---`;

const claudeResp = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'x-api-key': ANTHROPIC_KEY,
    'anthropic-version': '2023-06-01',
    'content-type': 'application/json',
  },
  body: JSON.stringify({
    model: 'claude-haiku-4-5',
    max_tokens: 4000,
    messages: [{ role: 'user', content: prompt }]
  })
});

const claudeData = await claudeResp.json();
if (claudeData.error) {
  console.error('[linkedin] Claude error:', claudeData.error);
  logRun({
    job: 'linkedin-ideas-nightly',
    result: 'error',
    durationMs: Date.now() - startTime,
    error: 'Claude API error: ' + JSON.stringify(claudeData.error)
  });
  process.exit(1);
}

const generatedContent = claudeData.content[0].text;
console.log('[linkedin] Generated content length:', generatedContent.length);

// ── 6. Create Notion page in ORCA workspace ──────────────────────────────────

console.log('[linkedin] Creating Notion page...');

const [tyear, tmonth, tday] = today.split('-').map(Number);
const dateFormatted = new Date(tyear, tmonth - 1, tday).toLocaleDateString('en-US', {
  month: 'long', day: 'numeric', year: 'numeric',
});

function chunkText(text, maxLen = 1900) {
  const chunks = [];
  while (text.length > maxLen) {
    let cut = text.lastIndexOf('\n', maxLen);
    if (cut < 0) cut = maxLen;
    chunks.push(text.substring(0, cut));
    text = text.substring(cut + 1);
  }
  if (text.trim()) chunks.push(text);
  return chunks;
}

function contentToBlocks(content) {
  const blocks = [];
  const sections = content.split('\n## ');

  blocks.push({
    object: 'block', type: 'callout',
    callout: {
      icon: { type: 'emoji', emoji: '📅' },
      rich_text: [{ type: 'text', text: { content: `Auto-generated from Granola meeting notes: ${dateFormatted}. Research: ${kbResults.length} KB matches + ${webResults.length} web + ${twitterResults.length} X/Twitter topics. Cross-referenced with Leadership & Operating Lens.` } }]
    }
  });
  blocks.push({ object: 'block', type: 'divider', divider: {} });

  for (const section of sections) {
    if (!section.trim()) continue;
    const lines = section.trim().split('\n');
    const heading = lines[0].replace(/^Post \d+:\s*/, '').trim();

    blocks.push({
      object: 'block', type: 'heading_2',
      heading_2: { rich_text: [{ type: 'text', text: { content: heading } }] }
    });

    const body = lines.slice(1).join('\n').trim();
    const chunks = chunkText(body);
    for (const chunk of chunks) {
      if (chunk.trim()) {
        blocks.push({
          object: 'block', type: 'paragraph',
          paragraph: { rich_text: [{ type: 'text', text: { content: chunk } }] }
        });
      }
    }
    blocks.push({ object: 'block', type: 'divider', divider: {} });
  }

  return blocks;
}

const children = contentToBlocks(generatedContent);

const notionResp = await fetch('https://api.notion.com/v1/pages', {
  method: 'POST',
  headers: orcaHeaders(),
  body: JSON.stringify({
    parent: { type: 'page_id', page_id: LINKEDIN_PARENT_PAGE_ID },
    icon: { type: 'emoji', emoji: '✍️' },
    properties: {
      title: { title: [{ type: 'text', text: { content: `Nate's Writing — ${dateFormatted}` } }] }
    },
    children
  })
});

const notionData = await notionResp.json();
if (!notionData.url) {
  console.error('[linkedin] Notion create error:', JSON.stringify(notionData));
  logRun({
    job: 'linkedin-ideas-nightly',
    result: 'error',
    durationMs: Date.now() - startTime,
    error: 'Notion create failed: ' + JSON.stringify(notionData)
  });
  process.exit(1);
}

const pageUrl = notionData.url;
console.log('[linkedin] Notion page created:', pageUrl);

// ── 7. Output summary & logging ─────────────────────────────────────────────

const titleMatches = generatedContent.match(/## Post \d+: (.+)/g) || [];
const titles = titleMatches.map(t => t.replace(/## Post \d+: /, '').trim());

console.log(`[linkedin] Done. Notion page: ${pageUrl}`);
console.log(`RESULT_URL=${pageUrl}`);
console.log(`RESULT_TITLES=${titles.join(' | ')}`);

// Log the successful run
logRun({
  job: 'linkedin-ideas-nightly',
  result: 'success',
  durationMs: Date.now() - startTime,
  details: {
    date: today,
    pagesFound: todayPages.length,
    pagesWithContent: meetingNotes.length,
    postsGenerated: titles.length,
    notionUrl: pageUrl,
    topicsExtracted: topics,
    kbResults: kbResults.length,
    webResults: webResults.length,
    twitterResults: twitterResults.length
  }
});
