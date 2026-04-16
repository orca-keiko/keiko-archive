#!/usr/bin/env node
/**
 * Cron Health Check Script
 * 
 * Generates a health report for all OpenClaw cron jobs.
 * Run manually or via health check endpoint.
 * 
 * Usage:
 *   node health-check.mjs                    # Full report
 *   node health-check.mjs --json             # JSON output
 *   node health-check.mjs --alerts-only      # Only show problems
 */

import { execSync } from 'child_process';
import { writeFileSync, appendFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const FLAGS = {
  json: process.argv.includes('--json'),
  alertsOnly: process.argv.includes('--alerts-only'),
  save: process.argv.includes('--save')
};

// ANSI colors for terminal output
const C = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  gray: '\x1b[90m'
};

function formatDuration(ms) {
  if (!ms) return '—';
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

function formatTime(ms) {
  if (!ms) return '—';
  const date = new Date(ms);
  const now = Date.now();
  const diff = now - ms;
  
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getExpectedIntervalMs(job) {
  if (job.schedule.kind === 'every') {
    return job.schedule.everyMs;
  }
  if (job.schedule.kind === 'cron') {
    // Estimate based on cron expression (rough approximation)
    const expr = job.schedule.expr;
    if (expr.includes('*/5')) return 5 * 60 * 1000;
    if (expr.includes('*/10')) return 10 * 60 * 1000;
    if (expr.includes('*/15')) return 15 * 60 * 1000;
    if (expr.includes('*/30')) return 30 * 60 * 1000;
    if (expr.startsWith('0 ')) return 60 * 60 * 1000; // Hourly
    return 24 * 60 * 60 * 1000; // Daily default
  }
  return 24 * 60 * 60 * 1000;
}

function checkJobHealth(job) {
  const alerts = [];
  const state = job.state || {};
  
  // Check 1: Consecutive errors
  if (state.consecutiveErrors >= 3) {
    alerts.push({
      severity: 'critical',
      message: `${state.consecutiveErrors} consecutive errors`,
      fix: 'Check logs: openclaw cron logs ' + job.name + ' --limit 50'
    });
  } else if (state.consecutiveErrors >= 1) {
    alerts.push({
      severity: 'warning',
      message: `${state.consecutiveErrors} consecutive error(s)`,
      fix: 'Monitor for recurrence'
    });
  }
  
  // Check 2: Last run status
  if (state.lastStatus === 'error') {
    alerts.push({
      severity: 'critical',
      message: 'Last run failed',
      fix: 'Check logs and restart job'
    });
  }
  
  // Check 3: Overdue runs
  if (state.lastRunAtMs && state.nextRunAtMs) {
    const expectedInterval = getExpectedIntervalMs(job);
    const timeSinceLastRun = Date.now() - state.lastRunAtMs;
    
    if (timeSinceLastRun > expectedInterval * 2) {
      alerts.push({
        severity: 'warning',
        message: `Overdue (expected every ${formatDuration(expectedInterval)})`,
        fix: 'Job may be stuck or disabled'
      });
    }
  }
  
  // Check 4: Delivery config validation
  if (job.delivery?.mode === 'none' && job.delivery?.channel) {
    alerts.push({
      severity: 'critical',
      message: 'Delivery config mismatch: mode=none but channel is set',
      fix: 'Delete & recreate job with --announce --channel slack'
    });
  }
  
  // Check 5: Job disabled
  if (!job.enabled) {
    alerts.push({
      severity: 'warning',
      message: 'Job is disabled',
      fix: 'Enable with: openclaw cron enable ' + job.name
    });
  }
  
  return alerts;
}

function generateReport(jobs) {
  const report = {
    generatedAt: new Date().toISOString(),
    summary: {
      total: jobs.length,
      healthy: 0,
      warnings: 0,
      critical: 0,
      disabled: 0
    },
    jobs: []
  };
  
  for (const job of jobs) {
    const alerts = checkJobHealth(job);
    const criticalCount = alerts.filter(a => a.severity === 'critical').length;
    const warningCount = alerts.filter(a => a.severity === 'warning').length;
    
    if (!job.enabled) report.summary.disabled++;
    else if (criticalCount > 0) report.summary.critical++;
    else if (warningCount > 0) report.summary.warnings++;
    else report.summary.healthy++;
    
    report.jobs.push({
      name: job.name,
      enabled: job.enabled,
      schedule: job.schedule,
      lastRun: {
        at: job.state?.lastRunAtMs ? new Date(job.state.lastRunAtMs).toISOString() : null,
        status: job.state?.lastStatus || 'unknown',
        duration: job.state?.lastDurationMs || 0
      },
      nextRun: job.state?.nextRunAtMs ? new Date(job.state.nextRunAtMs).toISOString() : null,
      consecutiveErrors: job.state?.consecutiveErrors || 0,
      alerts
    });
  }
  
  return report;
}

function printTerminalReport(report) {
  console.log('\n' + C.blue + '╔══════════════════════════════════════════════════════════╗' + C.reset);
  console.log(C.blue + '║' + C.reset + '           ORCA Cron Health Check Report                  ' + C.blue + '║' + C.reset);
  console.log(C.blue + '╚══════════════════════════════════════════════════════════╝' + C.reset);
  console.log(`${C.gray}Generated: ${report.generatedAt}${C.reset}\n`);
  
  // Summary
  console.log(`${C.green}✓ Healthy: ${report.summary.healthy}${C.reset}  ${C.yellow}⚠ Warnings: ${report.summary.warnings}${C.reset}  ${C.red}✗ Critical: ${report.summary.critical}${C.reset}  ${C.gray}⊘ Disabled: ${report.summary.disabled}${C.reset}\n`);
  
  // Job details
  for (const job of report.jobs) {
    const hasAlerts = job.alerts.length > 0;
    const statusIcon = !job.enabled ? '⊘' : 
                       job.alerts.some(a => a.severity === 'critical') ? '✗' :
                       job.alerts.some(a => a.severity === 'warning') ? '⚠' : '✓';
    const statusColor = !job.enabled ? C.gray :
                        job.alerts.some(a => a.severity === 'critical') ? C.red :
                        job.alerts.some(a => a.severity === 'warning') ? C.yellow : C.green;
    
    if (FLAGS.alertsOnly && !hasAlerts) continue;
    
    console.log(`${statusColor}${statusIcon}${C.reset} ${C.blue}${job.name}${C.reset}`);
    console.log(`   Last run: ${formatTime(new Date(job.lastRun.at).getTime())} (${job.lastRun.status}) | Duration: ${formatDuration(job.lastRun.duration)}`);
    console.log(`   Next run: ${job.nextRun ? formatTime(new Date(job.nextRun).getTime()) : '—'}`);
    
    if (job.consecutiveErrors > 0) {
      console.log(`   ${C.red}Consecutive errors: ${job.consecutiveErrors}${C.reset}`);
    }
    
    for (const alert of job.alerts) {
      const color = alert.severity === 'critical' ? C.red : C.yellow;
      console.log(`   ${color}[${alert.severity.toUpperCase()}]${C.reset} ${alert.message}`);
      console.log(`      ${C.gray}Fix: ${alert.fix}${C.reset}`);
    }
    console.log();
  }
}

async function main() {
  try {
    // Fetch cron jobs from OpenClaw
    const output = execSync('openclaw cron list --json 2>/dev/null', { encoding: 'utf-8' });
    const data = JSON.parse(output);
    const jobs = data.jobs || [];
    
    const report = generateReport(jobs);
    
    if (FLAGS.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      printTerminalReport(report);
    }
    
    // Persist to log file
    const logLine = JSON.stringify({
      timestamp: report.generatedAt,
      summary: report.summary
    }) + '\n';
    
    const logPath = join(__dirname, 'health-log.jsonl');
    appendFileSync(logPath, logLine);
    
    // Save full report if requested
    if (FLAGS.save) {
      const reportPath = join(__dirname, 'health-report-latest.json');
      writeFileSync(reportPath, JSON.stringify(report, null, 2));
      if (!FLAGS.json) {
        console.log(`${C.gray}Report saved to: ${reportPath}${C.reset}`);
      }
    }
    
    // Exit with error code if critical issues found
    const criticalCount = report.jobs.reduce((sum, j) => 
      sum + j.alerts.filter(a => a.severity === 'critical').length, 0);
    
    process.exit(criticalCount > 0 ? 1 : 0);
    
  } catch (error) {
    console.error(`${C.red}Error running health check:${C.reset}`, error.message);
    process.exit(2);
  }
}

main();
