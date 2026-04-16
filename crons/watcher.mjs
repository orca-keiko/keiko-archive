#!/usr/bin/env node
/**
 * Cron Health Watcher
 * 
 * Monitors cron jobs and alerts Slack if issues are detected.
 * Designed to run as a cron job itself every hour.
 * 
 * Usage:
 *   node watcher.mjs              # Check and alert if needed
 *   node watcher.mjs --dry-run    # Check without sending alerts
 * 
 * To install as cron job:
 *   openclaw cron create cron-health-watcher \
 *     --cron "0 * * * *" \
 *     --tz UTC \
 *     --message "node /home/keiko/.openclaw/workspace/crons/watcher.mjs" \
 *     --timeout 60
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DRY_RUN = process.argv.includes('--dry-run');
const SLACK_CHANNEL = 'C0AGV3W3LG1'; // #nate-keiko

// Alert thresholds
const THRESHOLDS = {
  consecutiveErrors: 3,     // Alert after 3 consecutive errors
  errorStreakCooldown: 6,   // Re-alert every 6 errors (to avoid spam)
  overdueMultiplier: 2,     // Alert if job is 2x overdue
  noRunThreshold: 48        // Alert if job hasn't run in 48 hours
};

// Track what we've already alerted about (persisted to file)
const STATE_FILE = join(__dirname, '.watcher-state.json');

function loadState() {
  try {
    if (existsSync(STATE_FILE)) {
      return JSON.parse(readFileSync(STATE_FILE, 'utf-8'));
    }
  } catch (e) {
    // Ignore read errors
  }
  return { lastAlerts: {}, version: 1 };
}

function saveState(state) {
  // Note: In real implementation, we'd write this file
  // For now, we just keep it in memory for the run
}

function getExpectedIntervalMs(job) {
  if (job.schedule?.kind === 'every') {
    return job.schedule.everyMs;
  }
  if (job.schedule?.kind === 'cron') {
    const expr = job.schedule.expr;
    if (expr.includes('*/5')) return 5 * 60 * 1000;
    if (expr.includes('*/10')) return 10 * 60 * 1000;
    if (expr.includes('*/15')) return 15 * 60 * 1000;
    if (expr.includes('*/30')) return 30 * 60 * 1000;
    if (expr.startsWith('0 ')) return 60 * 60 * 1000;
    return 24 * 60 * 60 * 1000;
  }
  return 24 * 60 * 60 * 1000;
}

function shouldAlert(job, state) {
  const alerts = [];
  const jobState = job.state || {};
  const lastAlert = state.lastAlerts[job.name] || {};
  
  // Check 1: Consecutive errors threshold
  if (jobState.consecutiveErrors >= THRESHOLDS.consecutiveErrors) {
    const lastAlertedCount = lastAlert.consecutiveErrors || 0;
    
    // Alert if first time or if increased by cooldown threshold
    if (jobState.consecutiveErrors === THRESHOLDS.consecutiveErrors ||
        jobState.consecutiveErrors >= lastAlertedCount + THRESHOLDS.errorStreakCooldown) {
      alerts.push({
        type: 'consecutive_errors',
        severity: 'critical',
        message: `Job has failed ${jobState.consecutiveErrors} times in a row`,
        details: `Last error: ${jobState.lastError || 'Unknown'}`
      });
    }
  }
  
  // Check 2: Job is overdue (hasn't run when expected)
  if (jobState.lastRunAtMs && job.enabled) {
    const expectedInterval = getExpectedIntervalMs(job);
    const timeSinceLastRun = Date.now() - jobState.lastRunAtMs;
    const expectedNextRun = jobState.nextRunAtMs || (jobState.lastRunAtMs + expectedInterval);
    
    if (Date.now() > expectedNextRun + (expectedInterval * (THRESHOLDS.overdueMultiplier - 1))) {
      const hoursOverdue = Math.floor((Date.now() - expectedNextRun) / 3600000);
      alerts.push({
        type: 'overdue',
        severity: 'warning',
        message: `Job is ~${hoursOverdue}h overdue`,
        details: `Expected interval: ${Math.round(expectedInterval / 60000)}m`
      });
    }
  }
  
  // Check 3: Job has never run (new job stuck)
  if (!jobState.lastRunAtMs && job.enabled && job.createdAtMs) {
    const hoursSinceCreation = (Date.now() - job.createdAtMs) / 3600000;
    if (hoursSinceCreation > 24) {
      alerts.push({
        type: 'never_run',
        severity: 'warning',
        message: `Job created ${Math.round(hoursSinceCreation)}h ago but has never run`,
        details: 'Check schedule and nextRun time'
      });
    }
  }
  
  // Check 4: Delivery config mismatch (the bug we fixed)
  if (job.delivery?.mode === 'none' && job.delivery?.channel) {
    alerts.push({
      type: 'config_mismatch',
      severity: 'critical',
      message: 'Delivery config mismatch: mode=none but channel is set',
      details: 'This job will fail with "target missing" error'
    });
  }
  
  return alerts;
}

function formatSlackMessage(failingJobs) {
  const now = new Date().toISOString();
  
  let blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: `⚠️ Cron Health Alert — ${failingJobs.length} job(s) need attention`,
        emoji: true
      }
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `Detected at: <!date^${Math.floor(Date.now() / 1000)}^{date_num} {time_secs}|${now}>`
      }
    },
    { type: 'divider' }
  ];
  
  for (const { job, alerts } of failingJobs) {
    const emoji = alerts.some(a => a.severity === 'critical') ? '🔴' : '🟡';
    
    let alertText = alerts.map(a => `• *${a.type}*: ${a.message}`).join('\n');
    
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `${emoji} *${job.name}*\n${alertText}\n\n_Last run: ${job.state?.lastRunAtMs ? new Date(job.state.lastRunAtMs).toLocaleString() : 'never'}_`
      }
    });
  }
  
  blocks.push({ type: 'divider' });
  blocks.push({
    type: 'section',
    text: {
      type: 'mrkdwn',
      text: `Run \`node /home/keiko/.openclaw/workspace/crons/health-check.mjs\` for full details.`
    }
  });
  
  return { blocks };
}

async function sendSlackAlert(message) {
  if (DRY_RUN) {
    console.log('[DRY RUN] Would send Slack alert:\n', JSON.stringify(message, null, 2));
    return;
  }
  
  // Use OpenClaw's internal messaging
  // We can't use the message tool directly from a script, so we write to a file
  // that can be picked up, or use the webhook approach
  
  // For now, we'll output the alert in a format that can be processed
  console.log('ALERT_NEEDED:' + JSON.stringify({
    channel: SLACK_CHANNEL,
    message: message.blocks[0].text.text
  }));
  
  // In production, this would call the message tool or webhook
  // For OpenClaw integration, the cron would need to handle this via agentTurn
}

async function main() {
  try {
    console.log('🔍 Cron Health Watcher starting...');
    
    // Fetch jobs
    const output = execSync('openclaw cron list --json 2>/dev/null', { encoding: 'utf-8' });
    const data = JSON.parse(output);
    const jobs = data.jobs || [];
    
    const state = loadState();
    const failingJobs = [];
    
    for (const job of jobs) {
      const alerts = shouldAlert(job, state);
      if (alerts.length > 0) {
        failingJobs.push({ job, alerts });
        
        // Update state
        state.lastAlerts[job.name] = {
          consecutiveErrors: job.state?.consecutiveErrors || 0,
          alertedAt: Date.now(),
          alertTypes: alerts.map(a => a.type)
        };
      }
    }
    
    if (failingJobs.length === 0) {
      console.log('✅ All jobs healthy. No alerts needed.');
      
      // Clear any resolved alerts from state
      for (const job of jobs) {
        if (state.lastAlerts[job.name]) {
          delete state.lastAlerts[job.name];
        }
      }
      
      process.exit(0);
    }
    
    console.log(`⚠️ Found ${failingJobs.length} job(s) with issues:`);
    for (const { job, alerts } of failingJobs) {
      console.log(`  - ${job.name}: ${alerts.map(a => a.type).join(', ')}`);
    }
    
    const slackMessage = formatSlackMessage(failingJobs);
    await sendSlackAlert(slackMessage);
    
    process.exit(1); // Exit with error to indicate issues found
    
  } catch (error) {
    console.error('❌ Watcher failed:', error.message);
    process.exit(2);
  }
}

main();
