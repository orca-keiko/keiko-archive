#!/usr/bin/env node
/**
 * Cron Config Validator
 * 
 * Validates cron job configuration and detects common misconfigurations.
 * Can check specific jobs or all jobs.
 * 
 * Usage:
 *   node validate-config.mjs                    # Validate all jobs
 *   node validate-config.mjs --job <name>       # Validate specific job
 *   node validate-config.mjs --fix              # Auto-fix where possible
 *   node validate-config.mjs --create <name>    # Interactive job creation wizard
 */

import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';

const FLAGS = {
  job: process.argv.find((_, i, arr) => arr[i - 1] === '--job'),
  fix: process.argv.includes('--fix'),
  create: process.argv.find((_, i, arr) => arr[i - 1] === '--create'),
  json: process.argv.includes('--json')
};

// Validation rules
const RULES = {
  // Rule 1: Delivery mode must match channel config
  deliveryMismatch: (job) => {
    const d = job.delivery || {};
    if (d.mode === 'none' && d.channel) {
      return {
        valid: false,
        severity: 'error',
        message: 'Delivery mode is "none" but channel is configured',
        details: `Channel: ${d.channel}, To: ${d.to || 'not set'}`,
        fix: 'Delete and recreate with --announce or --channel flag'
      };
    }
    if (d.mode === 'announce' && !d.channel) {
      return {
        valid: false,
        severity: 'error',
        message: 'Delivery mode is "announce" but no channel configured',
        details: 'Add --channel slack when creating the job',
        fix: 'Recreate with --announce --channel slack'
      };
    }
    return { valid: true };
  },
  
  // Rule 2: Timeout should be reasonable
  timeoutCheck: (job) => {
    const timeout = job.payload?.timeoutSeconds || 60;
    if (timeout < 10) {
      return {
        valid: false,
        severity: 'warning',
        message: `Timeout is very short (${timeout}s)`,
        details: 'Job may timeout prematurely',
        fix: 'Recreate with --timeout 60 (or higher)'
      };
    }
    if (timeout > 600) {
      return {
        valid: false,
        severity: 'warning',
        message: `Timeout is very long (${timeout}s)`,
        details: 'Long timeouts can mask stuck jobs',
        fix: 'Consider if job really needs 10+ minutes'
      };
    }
    return { valid: true };
  },
  
  // Rule 3: Schedule should be valid
  scheduleCheck: (job) => {
    if (job.schedule?.kind === 'cron') {
      const expr = job.schedule.expr;
      // Basic cron validation (5 fields)
      const parts = expr.split(' ');
      if (parts.length !== 5) {
        return {
          valid: false,
          severity: 'error',
          message: 'Invalid cron expression (should have 5 fields)',
          details: `Expression: "${expr}"`,
          fix: 'Use standard cron format: min hour day month weekday'
        };
      }
    }
    return { valid: true };
  },
  
  // Rule 4: Message payload should not be empty
  payloadCheck: (job) => {
    const message = job.payload?.message;
    if (!message || message.trim().length === 0) {
      return {
        valid: false,
        severity: 'error',
        message: 'Job has empty message payload',
        details: 'The job will run but do nothing',
        fix: 'Recreate with a valid --message or --message-file'
      };
    }
    return { valid: true };
  },
  
  // Rule 5: Timezone should be valid
  timezoneCheck: (job) => {
    if (job.schedule?.tz) {
      const validZones = ['America/Los_Angeles', 'America/Chicago', 'America/New_York', 'UTC', 'Europe/London'];
      if (!validZones.includes(job.schedule.tz)) {
        return {
          valid: false,
          severity: 'warning',
          message: `Uncommon timezone: ${job.schedule.tz}`,
          details: 'May not behave as expected',
          fix: `Consider using: ${validZones.join(', ')}`
        };
      }
    }
    return { valid: true };
  },
  
  // Rule 6: Session target should be appropriate
  sessionTargetCheck: (job) => {
    const target = job.sessionTarget;
    if (!target) {
      return {
        valid: false,
        severity: 'warning',
        message: 'No session target specified',
        details: 'Will use default behavior',
        fix: 'Consider using --isolated for clean execution'
      };
    }
    return { valid: true };
  }
};

function validateJob(job) {
  const results = [];
  
  for (const [ruleName, validator] of Object.entries(RULES)) {
    const result = validator(job);
    if (!result.valid) {
      results.push({
        rule: ruleName,
        ...result
      });
    }
  }
  
  return {
    job: job.name,
    valid: results.length === 0,
    issues: results
  };
}

function printResults(results) {
  const C = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    green: '\x1b[32m',
    blue: '\x1b[34m',
    gray: '\x1b[90m'
  };
  
  console.log('\n' + C.blue + '╔══════════════════════════════════════════════════════════╗' + C.reset);
  console.log(C.blue + '║' + C.reset + '           Cron Config Validation Report                  ' + C.blue + '║' + C.reset);
  console.log(C.blue + '╚══════════════════════════════════════════════════════════╝' + C.reset);
  console.log();
  
  const totalJobs = results.length;
  const validJobs = results.filter(r => r.valid).length;
  const jobsWithErrors = results.filter(r => r.issues.some(i => i.severity === 'error')).length;
  const jobsWithWarnings = results.filter(r => r.issues.some(i => i.severity === 'warning' && !r.issues.some(j => j.severity === 'error'))).length;
  
  console.log(`${C.green}✓ Valid: ${validJobs}${C.reset}  ${C.yellow}⚠ Warnings: ${jobsWithWarnings}${C.reset}  ${C.red}✗ Errors: ${jobsWithErrors}${C.reset}  ${C.gray}Total: ${totalJobs}${C.reset}\n`);
  
  for (const result of results) {
    if (result.valid) {
      console.log(`${C.green}✓${C.reset} ${C.blue}${result.job}${C.reset} — No issues`);
      continue;
    }
    
    const hasErrors = result.issues.some(i => i.severity === 'error');
    const icon = hasErrors ? `${C.red}✗${C.reset}` : `${C.yellow}⚠${C.reset}`;
    
    console.log(`${icon} ${C.blue}${result.job}${C.reset}`);
    
    for (const issue of result.issues) {
      const color = issue.severity === 'error' ? C.red : C.yellow;
      console.log(`   ${color}[${issue.severity.toUpperCase()}]${C.reset} ${issue.message}`);
      console.log(`      ${C.gray}${issue.details}${C.reset}`);
      if (FLAGS.fix) {
        console.log(`      ${C.blue}Suggested fix:${C.reset} ${issue.fix}`);
      }
    }
    console.log();
  }
  
  // Summary of fixes needed
  if (FLAGS.fix && jobsWithErrors > 0) {
    console.log(C.blue + 'Recommended actions:' + C.reset);
    console.log('Run these commands to recreate broken jobs:\n');
    
    for (const result of results) {
      if (!result.valid && result.issues.some(i => i.severity === 'error')) {
        console.log(`${C.gray}# Fix ${result.job}:${C.reset}`);
        console.log(`openclaw cron delete ${result.job}`);
        console.log(`openclaw cron create ${result.job} ... # Recreate with proper flags\n`);
      }
    }
  }
}

function generateCreateCommand(job) {
  // Generate a command to recreate the job with fixes
  let cmd = `openclaw cron create ${job.name} \\\n`;
  
  if (job.schedule?.kind === 'cron') {
    cmd += `  --cron "${job.schedule.expr}" \\\n`;
    if (job.schedule.tz) {
      cmd += `  --tz ${job.schedule.tz} \\\n`;
    }
  } else if (job.schedule?.kind === 'every') {
    cmd += `  --every ${job.schedule.everyMs}ms \\\n`;
  }
  
  // Delivery config
  const d = job.delivery || {};
  if (d.mode === 'announce') {
    cmd += `  --announce \\\n`;
    if (d.channel) {
      cmd += `  --channel ${d.channel} \\\n`;
    }
  } else if (d.mode === 'reply') {
    cmd += `  --reply \\\n`;
  }
  
  if (job.payload?.timeoutSeconds) {
    cmd += `  --timeout ${job.payload.timeoutSeconds} \\\n`;
  }
  
  cmd += `  --message "${(job.payload?.message || '').replace(/"/g, '\\"').substring(0, 50)}..."`;
  
  return cmd;
}

async function main() {
  try {
    let jobs = [];
    
    if (FLAGS.job) {
      // Get specific job
      const output = execSync(`openclaw cron list --json 2>/dev/null`, { encoding: 'utf-8' });
      const data = JSON.parse(output);
      const job = data.jobs.find(j => j.name === FLAGS.job);
      if (!job) {
        console.error(`Job "${FLAGS.job}" not found`);
        process.exit(1);
      }
      jobs = [job];
    } else {
      // Get all jobs
      const output = execSync('openclaw cron list --json 2>/dev/null', { encoding: 'utf-8' });
      const data = JSON.parse(output);
      jobs = data.jobs || [];
    }
    
    const results = jobs.map(validateJob);
    
    if (FLAGS.json) {
      console.log(JSON.stringify(results, null, 2));
    } else {
      printResults(results);
    }
    
    // Exit with error if any validation failed
    const hasErrors = results.some(r => r.issues.some(i => i.severity === 'error'));
    process.exit(hasErrors ? 1 : 0);
    
  } catch (error) {
    console.error('Validation failed:', error.message);
    process.exit(2);
  }
}

main();
