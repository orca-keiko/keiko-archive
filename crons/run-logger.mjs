/**
 * Cron Run Logger
 * 
 * Provides persistent logging for cron job executions,
 * even when jobs exit with NO_REPLY.
 * 
 * Usage:
 *   import { logRun } from '../crons/run-logger.mjs';
 *   
 *   await logRun({
 *     job: 'linkedin-ideas-nightly',
 *     result: 'success',  // 'success' | 'no_work' | 'error'
 *     details: { postsGenerated: 5, notionUrl: '...' }
 *   });
 */

import { appendFileSync, readFileSync, existsSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LOG_FILE = join(__dirname, 'run-log.jsonl');
const MAX_LOG_ENTRIES = 10000; // Rotate after 10k entries

/**
 * Log a cron job run
 * @param {Object} entry - The log entry
 * @param {string} entry.job - Job name
 * @param {string} entry.result - 'success' | 'no_work' | 'error' | 'timeout'
 * @param {number} entry.durationMs - Execution duration
 * @param {Object} [entry.details] - Additional details
 * @param {string} [entry.error] - Error message if result is 'error'
 */
export function logRun(entry) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    ...entry
  };
  
  try {
    appendFileSync(LOG_FILE, JSON.stringify(logEntry) + '\n');
    
    // Check if rotation needed
    if (existsSync(LOG_FILE)) {
      const lines = readFileSync(LOG_FILE, 'utf-8').split('\n').filter(Boolean);
      if (lines.length > MAX_LOG_ENTRIES) {
        // Keep last 5000 entries
        const recent = lines.slice(-5000);
        writeFileSync(LOG_FILE, recent.join('\n') + '\n');
      }
    }
  } catch (e) {
    // Silent fail - don't break the job if logging fails
    console.error('[CronLogger] Failed to write log:', e.message);
  }
}

/**
 * Get recent runs for a job
 * @param {string} jobName - Job name
 * @param {number} [limit=10] - Number of entries
 * @returns {Array} Recent log entries
 */
export function getRecentRuns(jobName, limit = 10) {
  try {
    if (!existsSync(LOG_FILE)) return [];
    
    const lines = readFileSync(LOG_FILE, 'utf-8')
      .split('\n')
      .filter(Boolean)
      .map(line => JSON.parse(line))
      .filter(entry => !jobName || entry.job === jobName)
      .slice(-limit);
    
    return lines;
  } catch (e) {
    return [];
  }
}

/**
 * Get job statistics
 * @param {string} [jobName] - Specific job or all jobs
 * @param {number} [days=7] - Lookback period
 * @returns {Object} Statistics
 */
export function getStats(jobName, days = 7) {
  const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
  const runs = getRecentRuns(jobName, 1000).filter(r => new Date(r.timestamp).getTime() > cutoff);
  
  const stats = {
    total: runs.length,
    success: runs.filter(r => r.result === 'success').length,
    noWork: runs.filter(r => r.result === 'no_work').length,
    error: runs.filter(r => r.result === 'error').length,
    timeout: runs.filter(r => r.result === 'timeout').length,
    avgDurationMs: 0
  };
  
  const durations = runs.filter(r => r.durationMs).map(r => r.durationMs);
  if (durations.length > 0) {
    stats.avgDurationMs = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
  }
  
  return stats;
}

// CLI usage
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const command = args[0];
  
  if (command === 'recent' && args[1]) {
    console.log(JSON.stringify(getRecentRuns(args[1], parseInt(args[2]) || 10), null, 2));
  } else if (command === 'stats' && args[1]) {
    console.log(JSON.stringify(getStats(args[1], parseInt(args[2]) || 7), null, 2));
  } else if (command === 'tail') {
    const lines = getRecentRuns(null, parseInt(args[1]) || 20);
    for (const line of lines) {
      console.log(`${line.timestamp} | ${line.job.padEnd(30)} | ${line.result.padEnd(10)} | ${line.durationMs ? line.durationMs + 'ms' : '-'}`);
    }
  } else {
    console.log('Usage: node run-logger.mjs [recent <job> [limit] | stats <job> [days] | tail [limit]]');
  }
}
