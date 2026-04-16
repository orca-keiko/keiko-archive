#!/usr/bin/env node
/**
 * Fix Cron Tracking
 * Updates cron jobs to add missing lastRunAtMs tracking from run logs
 */

const fs = require('fs');
const path = require('path');

const CRON_JOBS_FILE = '/home/keiko/.openclaw/cron/jobs.json';
const CRON_RUNS_DIR = '/home/keiko/.openclaw/cron/runs';

function loadJobs() {
  const data = fs.readFileSync(CRON_JOBS_FILE, 'utf8');
  return JSON.parse(data);
}

function saveJobs(jobs) {
  fs.writeFileSync(CRON_JOBS_FILE, JSON.stringify({ version: 1, jobs }, null, 2));
}

function getLastRunTimestamp(jobId) {
  const runFile = path.join(CRON_RUNS_DIR, `${jobId}.jsonl`);
  try {
    if (!fs.existsSync(runFile)) return null;
    const lines = fs.readFileSync(runFile, 'utf8').trim().split('\n').filter(Boolean);
    if (lines.length === 0) return null;
    
    const lastRun = JSON.parse(lines[lines.length - 1]);
    return lastRun.timestampMs || lastRun.startedAtMs || null;
  } catch (e) {
    return null;
  }
}

function main() {
  const data = loadJobs();
  let updated = 0;
  
  const jobs = data.jobs.map(job => {
    const state = job.state || {};
    
    // If missing lastRunAtMs but has run logs, fix it
    if (!state.lastRunAtMs) {
      const lastRunTs = getLastRunTimestamp(job.id);
      if (lastRunTs) {
        console.log(`Fixing ${job.name}: adding lastRunAtMs = ${new Date(lastRunTs).toISOString()}`);
        job.state = {
          ...state,
          lastRunAtMs: lastRunTs,
          lastStatus: state.lastStatus || 'ok'
        };
        updated++;
      }
    }
    
    return job;
  });
  
  if (updated > 0) {
    saveJobs(jobs);
    console.log(`\n✅ Updated ${updated} job(s) with missing tracking data`);
    
    // Backup the old file
    const backupPath = `${CRON_JOBS_FILE}.bak.${Date.now()}`;
    fs.copyFileSync(CRON_JOBS_FILE, backupPath);
    console.log(`📦 Backup saved to ${backupPath}`);
  } else {
    console.log('✅ All jobs have proper tracking data');
  }
}

main();
