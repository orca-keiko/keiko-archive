/**
 * fetch-granola-actions.mjs
 * 
 * Fetches the prior day's Granola meeting notes from Nate's personal Notion
 * and extracts action items. Outputs plain text for the daily brief.
 * 
 * Run from: /home/keiko/.openclaw/workspace/scripts/
 *   node fetch-granola-actions.mjs
 * 
 * Outputs:
 *   GRANOLA_ACTIONS_START
 *   • [action item] (from [meeting name])
 *   ...
 *   GRANOLA_ACTIONS_END
 */

import { createClient } from '@supabase/supabase-js';

// ── Load secrets ─────────────────────────────────────────────────────────────

if (process.env.SUPABASE_SERVICE_KEY && !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_KEY;
}
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);
const { data: nateToken } = await supabase.rpc('get_secret', { secret_name: 'NOTION_SECRET_TOKEN_NATE' });
if (!nateToken) {
  console.log('GRANOLA_ACTIONS_START\n(Could not load Notion token)\nGRANOLA_ACTIONS_END');
  process.exit(0);
}

const NOTION_VERSION = '2022-06-28';
const headers = { 'Authorization': `Bearer ${nateToken}`, 'Notion-Version': NOTION_VERSION };

// ── Determine target date (yesterday CT) ─────────────────────────────────────

const now = new Date();
// Subtract 1 day to get yesterday
const yesterday = new Date(now);
yesterday.setDate(yesterday.getDate() - 1);
const targetDate = yesterday.toISOString().split('T')[0]; // YYYY-MM-DD

// ── Fetch all pages edited on target date ─────────────────────────────────────

let allPages = [];
let cursor = undefined;
do {
  const resp = await fetch('https://api.notion.com/v1/search', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ page_size: 100, start_cursor: cursor })
  });
  const data = await resp.json();
  if (!data.results) break;
  allPages.push(...data.results);
  cursor = data.has_more ? data.next_cursor : undefined;
} while (cursor);

const targetPages = allPages.filter(p => p.last_edited_time?.startsWith(targetDate));

if (targetPages.length === 0) {
  console.log(`GRANOLA_ACTIONS_START\n(No meeting notes found for ${targetDate})\nGRANOLA_ACTIONS_END`);
  process.exit(0);
}

// ── Fetch block content for each page ────────────────────────────────────────

async function getBlocks(id) {
  const resp = await fetch(`https://api.notion.com/v1/blocks/${id}/children?page_size=100`, { headers });
  const data = await resp.json();
  return data.results || [];
}

async function getPageTitle(id) {
  const resp = await fetch(`https://api.notion.com/v1/pages/${id}`, { headers });
  const data = await resp.json();
  const titleArr = data.properties?.title?.title || [];
  return titleArr.map(t => t.plain_text).join('') || '(untitled meeting)';
}

// ── Extract action items ──────────────────────────────────────────────────────

const allActionItems = [];

for (const page of targetPages) {
  const [title, blocks] = await Promise.all([
    getPageTitle(page.id),
    getBlocks(page.id)
  ]);

  // Look for action item sections and bullet points
  let inActionSection = false;
  const pageActions = [];

  for (const block of blocks) {
    const textArr = block[block.type]?.rich_text || [];
    const text = textArr.map(t => t.plain_text).join('').trim();

    if (!text) continue;

    // Detect action item sections by heading keywords
    if (block.type === 'heading_1' || block.type === 'heading_2' || block.type === 'heading_3') {
      const lower = text.toLowerCase();
      inActionSection = lower.includes('action') || lower.includes('next step') || lower.includes('follow up') || lower.includes('to do') || lower.includes('todo');
      continue;
    }

    if (inActionSection && (block.type === 'bulleted_list_item' || block.type === 'numbered_list_item' || block.type === 'to_do')) {
      if (text.length > 5) {
        pageActions.push(text);
      }
    }

    // Also catch lines that look like action items even outside sections
    // (Granola often has "Next Steps" as a paragraph, not a heading)
    if (!inActionSection && block.type === 'paragraph') {
      const lower = text.toLowerCase();
      if (lower.startsWith('next step') || lower.startsWith('action item') || lower.startsWith('follow up')) {
        inActionSection = true;
      }
    }
  }

  if (pageActions.length > 0) {
    // Attach meeting name to each action
    const meetingLabel = title === '(untitled meeting)' ? 'meeting' : title;
    pageActions.forEach(a => allActionItems.push({ action: a, meeting: meetingLabel }));
  }
}

// ── Output ────────────────────────────────────────────────────────────────────

console.log('GRANOLA_ACTIONS_START');
if (allActionItems.length === 0) {
  console.log(`(No explicit action items found in ${targetPages.length} meeting notes from ${targetDate})`);
} else {
  allActionItems.forEach(({ action, meeting }) => {
    console.log(`• ${action} _(from: ${meeting})_`);
  });
}
console.log('GRANOLA_ACTIONS_END');
