#!/usr/bin/env node
/**
 * Cron Health Monitor
 * Checks all cron jobs for health issues and alerts if problems found
 */

const fs = require('fs');
const path = require('path');

const CRON_JOBS_FILE = '/home/keiko/.openclaw/cron/jobs.json';
const CRON_RUNS_DIR = '/home/keiko/.openclaw/cron/runs';
const ALERT_THRESHOLD_MISSED_RUNS = 2;
const ALERT_THRESHOLD_HOURS_SINCE_RUN = 25;

function loadJobs() {
  try {
    const data = fs.readFileSync(CRON_JOBS_FILE, 'utf8');
    return JSON.parse(data).jobs || [];
  } catch (e) {
    console.error('Failed to load jobs:', e.message);
    return [];
  }
}

function getLastRunInfo(jobId) {
  const runFile = path.join(CRON_RUNS_DIR, `${jobId}.jsonl`);
  try {
    if (!fs.existsSync(runFile)) return null;
    const lines = fs.readFileSync(runFile, 'utf8').trim().split('\n').filter(Boolean);
    if (lines.length === 0) return null;
    
    // Get the last line (most recent run)
    const lastRun = JSON.parse(lines[lines.length - 1]);
    return {
      timestamp: lastRun.timestampMs || lastRun.startedAtMs,
      status: lastRun.status,
      durationMs: lastRun.durationMs
    };
  } catch (e) {
    return null;
  }
}

function getRunHistory(jobId, count = 5) {
  const runFile = path.join(CRON_RUNS_DIR, `${jobId}.jsonl`);
  try {
    if (!fs.existsSync(runFile)) return [];
    const lines = fs.readFileSync(runFile, 'utf8').trim().split('\n').filter(Boolean);
    return lines.slice(-count).map(l => {
      const run = JSON.parse(l);
      return {
        timestamp: run.timestampMs || run.startedAtMs,
        status: run.status,
        durationMs: run.durationMs
      };
    });
  } catch (e) {
    return [];
  }
}

function hoursSince(timestampMs) {
  if (!timestampMs) return Infinity;
  return (Date.now() - timestampMs) / (1000 * 60 * 60);
}

function formatDuration(ms) {
  if (!ms) return 'unknown';
  if (ms < 60000) return `${Math.round(ms / 1000)}s`;
  return `${Math.round(ms / 60000)}m`;
}

function formatTime(timestampMs) {
  if (!timestampMs) return 'never';
  const date = new Date(timestampMs);
  const hoursAgo = Math.round(hoursSince(timestampMs));
  return `${date.toISOString().replace('T', ' ').slice(0, 16)} (${hoursAgo}h ago)`;
}

function checkJobHealth(job) {
  const issues = [];
  const state = job.state || {};
  const lastRun = getLastRunInfo(job.id);
  const history = getRunHistory(job.id, 5);
  
  // Check 1: Missing lastRunAtMs tracking
  if (!state.lastRunAtMs && lastRun) {
    issues.push({
      type: 'missing_tracking',
      severity: 'warning',
      message: `Job is missing lastRunAtMs in state file (found in run logs)`
    });
  }
  
  // Check 2: Hasn't run in too long
  const lastRunTime = state.lastRunAtMs || (lastRun && lastRun.timestamp);
  const hoursSinceLastRun = hoursSince(lastRunTime);
  
  if (hoursSinceLastRun > ALERT_THRESHOLD_HOURS_SINCE_RUN) {
    issues.push({
      type: 'stale',
      severity: 'error',
      message: `No successful run in ${Math.round(hoursSinceLastRun)} hours (threshold: ${ALERT_THRESHOLD_HOURS_SINCE_RUN}h)`
    });
  }
  
  // Check 3: Recent consecutive errors
  const recentErrors = history.filter(r => r.status === 'error').length;
  if (recentErrors >= ALERT_THRESHOLD_MISSED_RUNS) {
    issues.push({
      type: 'consecutive_errors',
      severity: 'error',
      message: `${recentErrors} recent errors in last ${history.length} runs`
    });
  }
  
  // Check 4: Job is disabled
  if (!job.enabled) {
    issues.push({
      type: 'disabled',
      severity: 'warning',
      message: 'Job is disabled'
    });
  }
  
  return {
    job,
    lastRun: lastRunTime ? formatTime(lastRunTime) : 'never',
    lastDuration: lastRun ? formatDuration(lastRun.durationMs) : 'unknown',
    lastStatus: lastRun ? lastRun.status : 'unknown',
    recentRuns: history.length,
    issues
  };
}

function generateReport() {
  const jobs = loadJobs();
  const results = jobs.map(checkJobHealth);
  
  const errors = results.filter(r => r.issues.some(i => i.severity === 'error'));
  const warnings = results.filter(r => r.issues.some(i => i.severity === 'warning') && !r.issues.some(i => i.severity === 'error'));
  const healthy = results.filter(r => r.issues.length === 0);
  
  let report = `:stethoscope: *Cron Health Report — ${new Date().toISOString().slice(0, 16)} UTC*\n`;
  report += `_${jobs.length} jobs monitored_\n\n`;
  
  if (errors.length > 0) {
    report += `:red_circle: *Errors (${errors.length})*\n`;
    errors.forEach(r => {
      report += `• *${r.job.name}*\n`;
      r.issues.filter(i => i.severity === 'error').forEach(i => {
        report += `  → ${i.message}\n`;
      });
      report += `  _Last run: ${r.lastRun} | Duration: ${r.lastDuration}_\n`;
    });
    report += '\n';
  }
  
  if (warnings.length > 0) {
    report += `:yellow_circle: *Warnings (${warnings.length})*\n`;
    warnings.forEach(r => {
      report += `• *${r.job.name}*\n`;
      r.issues.forEach(i => {
        report += `  → ${i.message}\n`;
      });
      report += `  _Last run: ${r.lastRun} | Duration: ${r.lastDuration}_\n`;
    });
    report += '\n';
  }
  
  report += `:white_check_mark: *Healthy (${healthy.length})*\n`;
  healthy.forEach(r => {
    report += `• ${r.job.name} — _${r.lastRun}_\n`;
  });
  
  // Add recommendations
  const allIssues = results.flatMap(r => r.issues);
  if (allIssues.some(i => i.type === 'missing_tracking')) {
    report += '\n:bulb: *Recommendations:*\n';
    report += '• Some jobs are missing lastRunAtMs tracking — run the fix-cron-tracking script\n';
  }
  
  return {
    report,
    hasErrors: errors.length > 0,
    hasWarnings: warnings.length > 0,
    errorCount: errors.length,
    warningCount: warnings.length
  };
}

// Main execution
const result = generateReport();
console.log(result.report);

// Exit with error code if there are errors (for alerting)
process.exit(result.hasErrors ? 1 : 0);
