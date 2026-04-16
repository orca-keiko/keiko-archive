#!/usr/bin/env node
/**
 * Daily Action Item Reconciliation Cron
 * 
 * Reviews memory/YYYY-MM-DD.md and MEMORY.md to:
 * 1. Find action items, blockers, and todos from the day
 * 2. Cross-check against actual infrastructure state
 * 3. Flag stale items that are already resolved
 * 4. Post reconciliation summary to #nate-keiko
 */

import { readFile, readdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join, basename } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const MEMORY_DIR = join(__dirname, '..', 'memory');
const MEMORY_FILE = join(__dirname, '..', 'MEMORY.md');

// Get today's date in YYYY-MM-DD format (America/Los_Angeles)
function getTodayCT() {
  const now = new Date();
  const ctDate = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  return ctDate.toISOString().split('T')[0];
}

// Get yesterday's date too for cross-checking
function getYesterdayCT() {
  const now = new Date();
  const ctDate = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  ctDate.setDate(ctDate.getDate() - 1);
  return ctDate.toISOString().split('T')[0];
}

// Parse memory file for action items
async function parseMemoryFile(date) {
  const filepath = join(MEMORY_DIR, `${date}.md`);
  if (!existsSync(filepath)) {
    return { actionItems: [], blockers: [], completions: [], filepath: null };
  }

  const content = await readFile(filepath, 'utf-8');
  const lines = content.split('\n');
  
  const actionItems = [];
  const blockers = [];
  const completions = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lower = line.toLowerCase();

    // Check for action items (various patterns)
    if (line.match(/^[-*]\s*\[?\s*\]?\s*(action|todo|task|follow.up)/i) ||
        line.match(/^[-*]\s*(need|needs|waiting|awaiting)/i) ||
        line.match(/\b(open action|action item|follow up)\b/i)) {
      actionItems.push({ line: line.trim(), context: getContext(lines, i) });
    }

    // Check for blockers
    if (line.match(/^[-*]\s*\[?\s*\]?\s*(blocked|blocker|blocking)/i) ||
        line.match(/\b(blocked on|blocking|stuck on)\b/i)) {
      blockers.push({ line: line.trim(), context: getContext(lines, i) });
    }

    // Check for completions (to cross-reference)
    if (line.match(/^[-*]\s*\[x\]/i) ||
        line.match(/\b(done|complete|fixed|resolved)\b/i) ||
        line.includes('✅')) {
      completions.push(line.trim());
    }
  }

  return { actionItems, blockers, completions, filepath };
}

// Get surrounding context for an item
function getContext(lines, index, radius = 2) {
  const start = Math.max(0, index - radius);
  const end = Math.min(lines.length, index + radius + 1);
  return lines.slice(start, end).join('\n');
}

// Parse MEMORY.md for infrastructure state
async function parseInfrastructureState() {
  if (!existsSync(MEMORY_FILE)) {
    return { services: {}, warnings: ['MEMORY.md not found'] };
  }

  const content = await readFile(MEMORY_FILE, 'utf-8');
  const services = {};
  const warnings = [];

  // Check for service statuses
  const serviceChecks = [
    { name: 'Supabase', patterns: [/supabase.*✅/i, /supabase.*complete/i, /supabase.*live/i] },
    { name: 'Linear', patterns: [/linear.*✅/i, /linear.*complete/i, /linear.*working/i] },
    { name: 'Notion ORCA', patterns: [/notion.*orca.*✅/i, /notion.*connected/i] },
    { name: 'Notion Nate', patterns: [/notion.*nate.*✅/i, /notion.*personal.*✅/i] },
    { name: 'GitHub', patterns: [/github.*✅/i, /github.*confirmed/i] },
    { name: 'Vercel', patterns: [/vercel.*✅/i, /vercel.*live/i] },
    { name: 'Memory API', patterns: [/memory api.*✅/i, /memory api.*live/i, /memory api.*operational/i] },
  ];

  for (const check of serviceChecks) {
    const isWorking = check.patterns.some(p => p.test(content));
    services[check.name] = isWorking ? 'operational' : 'unknown';
  }

  // Check for explicit warnings
  if (content.includes('⚠️') || content.includes('WARNING')) {
    const warningMatches = content.match(/⚠️.*$/gm) || [];
    warnings.push(...warningMatches.slice(0, 5));
  }

  return { services, warnings };
}

// Reconcile and find stale items
function reconcileItems(dailyItems, infraState) {
  const stale = [];
  const valid = [];
  const needsClarification = [];

  // Service name mappings
  const serviceMappings = {
    'supabase': 'Supabase',
    'linear': 'Linear',
    'notion orca': 'Notion ORCA',
    'notion nate': 'Notion Nate',
    'notion personal': 'Notion Nate',
    'github': 'GitHub',
    'vercel': 'Vercel',
    'memory api': 'Memory API',
  };

  // Check all blockers
  for (const blocker of dailyItems.blockers) {
    let isStale = false;
    let reason = '';

    for (const [keyword, serviceName] of Object.entries(serviceMappings)) {
      if (blocker.line.toLowerCase().includes(keyword)) {
        if (infraState.services[serviceName] === 'operational') {
          isStale = true;
          reason = `${serviceName} marked operational in MEMORY.md`;
        }
      }
    }

    // Check for temporal markers that suggest it's old
    if (blocker.line.match(/\b(yesterday|last week|feb \d+|march \d+)\b/i)) {
      needsClarification.push({ ...blocker, reason: 'Has temporal marker - verify still current' });
    } else if (isStale) {
      stale.push({ ...blocker, reason });
    } else {
      valid.push(blocker);
    }
  }

  // Check action items similarly
  for (const item of dailyItems.actionItems) {
    let isStale = false;
    let reason = '';

    for (const [keyword, serviceName] of Object.entries(serviceMappings)) {
      if (item.line.toLowerCase().includes(keyword)) {
        if (infraState.services[serviceName] === 'operational') {
          isStale = true;
          reason = `${serviceName} marked operational in MEMORY.md`;
        }
      }
    }

    if (item.line.match(/\b(yesterday|last week|feb \d+|march \d+)\b/i)) {
      needsClarification.push({ ...item, reason: 'Has temporal marker - verify still current' });
    } else if (isStale) {
      stale.push({ ...item, reason });
    } else {
      valid.push(item);
    }
  }

  return { stale, valid, needsClarification };
}

// Generate summary report
function generateReport(dates, results, infraState, reconciliation) {
  const lines = [
    `📋 Daily Action Item Reconciliation — ${dates.join(', ')}`,
    '',
    '## Infrastructure State (from MEMORY.md)',
  ];

  for (const [service, status] of Object.entries(infraState.services)) {
    const icon = status === 'operational' ? '✅' : '❓';
    lines.push(`${icon} ${service}: ${status}`);
  }

  lines.push('');
  lines.push('## Action Items Found');
  
  let totalItems = 0;
  for (const [date, data] of Object.entries(results)) {
    const count = data.actionItems.length + data.blockers.length;
    totalItems += count;
    lines.push(`- ${date}: ${count} items (${data.actionItems.length} actions, ${data.blockers.length} blockers)`);
  }

  if (totalItems === 0) {
    lines.push('_No action items found in recent memory files_');
  }

  lines.push('');

  // Stale items section
  if (reconciliation.stale.length > 0) {
    lines.push('## ⚠️ Potentially Stale Items');
    lines.push('These appear to reference services that are already operational:');
    lines.push('');
    for (const item of reconciliation.stale.slice(0, 5)) {
      lines.push(`- ${item.line}`);
      lines.push(`  _Reason: ${item.reason}_`);
    }
    if (reconciliation.stale.length > 5) {
      lines.push(`_... and ${reconciliation.stale.length - 5} more_`);
    }
    lines.push('');
  }

  // Valid open items
  if (reconciliation.valid.length > 0) {
    lines.push('## 🟡 Valid Open Items');
    for (const item of reconciliation.valid.slice(0, 10)) {
      lines.push(`- ${item.line}`);
    }
    if (reconciliation.valid.length > 10) {
      lines.push(`_... and ${reconciliation.valid.length - 10} more_`);
    }
    lines.push('');
  }

  // Needs clarification
  if (reconciliation.needsClarification.length > 0) {
    lines.push('## ❓ Needs Clarification');
    lines.push('Items with temporal markers - verify if still relevant:');
    for (const item of reconciliation.needsClarification.slice(0, 5)) {
      lines.push(`- ${item.line}`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('_Auto-generated by daily-reconcile cron_');

  return lines.join('\n');
}

// Send message to Slack via stdout (for OpenClaw to capture)
function sendToSlack(message) {
  // Output in a format that OpenClaw can route
  console.log('[[SLACK_MESSAGE_START]]');
  console.log(message);
  console.log('[[SLACK_MESSAGE_END]]');
}

// Main execution
async function main() {
  try {
    const today = getTodayCT();
    const yesterday = getYesterdayCT();
    const dates = [today, yesterday];

    console.error(`[reconcile] Running for dates: ${dates.join(', ')}`);

    // Parse memory files
    const results = {};
    for (const date of dates) {
      results[date] = await parseMemoryFile(date);
    }

    // Parse infrastructure state
    const infraState = await parseInfrastructureState();

    // Combine all items for reconciliation
    const allItems = {
      actionItems: [],
      blockers: [],
      completions: [],
    };
    for (const data of Object.values(results)) {
      allItems.actionItems.push(...data.actionItems);
      allItems.blockers.push(...data.blockers);
      allItems.completions.push(...data.completions);
    }

    // Reconcile
    const reconciliation = reconcileItems(allItems, infraState);

    // Generate report
    const report = generateReport(dates, results, infraState, reconciliation);

    // Output for OpenClaw
    sendToSlack(report);

    // Also output stats to stderr for logging
    console.error(`[reconcile] Summary: ${reconciliation.valid.length} valid, ${reconciliation.stale.length} stale, ${reconciliation.needsClarification.length} needs clarification`);

  } catch (error) {
    console.error('[reconcile] Error:', error.message);
    process.exit(1);
  }
}

main();
