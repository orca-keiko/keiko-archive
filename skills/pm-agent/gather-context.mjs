#!/usr/bin/env node
/**
 * gather-context.mjs
 * Fetches codebase structure + key files from a GitHub repo to inform PRD writing.
 * 
 * Usage:
 *   node gather-context.mjs [repo] [--depth N] [--paths path1,path2]
 * 
 * Examples:
 *   node gather-context.mjs thenatechambers/cortex
 *   node gather-context.mjs thenatechambers/cortex --paths app/api,app/components
 * 
 * Outputs a structured context block suitable for pasting into a PRD prompt.
 */

import { execSync } from 'child_process';
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKSPACE = join(__dirname, '..', '..');

// Load secrets if not already in env
if (!process.env.GITHUB_TOKEN_PERSONAL) {
  await import(join(WORKSPACE, 'bootstrap', 'load-secrets.mjs'));
}

const GITHUB_TOKEN = process.env.GITHUB_TOKEN_PERSONAL;

// ── Args ─────────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const repo = args[0] || 'thenatechambers/cortex';
const depthIdx = args.indexOf('--depth');
const depth = depthIdx !== -1 ? parseInt(args[depthIdx + 1]) : 3;
const pathsIdx = args.indexOf('--paths');
const specificPaths = pathsIdx !== -1 ? args[pathsIdx + 1].split(',') : null;

// ── GitHub API helpers ───────────────────────────────────────────────────────

async function ghGet(endpoint) {
  const res = await fetch(`https://api.github.com${endpoint}`, {
    headers: {
      'Authorization': `Bearer ${GITHUB_TOKEN}`,
      'Accept': 'application/vnd.github.v3+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  });
  if (!res.ok) throw new Error(`GitHub API error ${res.status}: ${endpoint}`);
  return res.json();
}

async function getTree(repo, branch = 'main') {
  const data = await ghGet(`/repos/${repo}/git/trees/${branch}?recursive=1`);
  return data.tree || [];
}

async function getFileContent(repo, path) {
  try {
    const data = await ghGet(`/repos/${repo}/contents/${path}`);
    if (data.encoding === 'base64') {
      return Buffer.from(data.content, 'base64').toString('utf-8');
    }
    return data.content;
  } catch (e) {
    return `[Could not fetch: ${e.message}]`;
  }
}

// ── Key files to always include if they exist ────────────────────────────────

const ALWAYS_FETCH = [
  'README.md',
  'ORCA-CONTEXT.md',
  'package.json',
  '.env.example',
  'app/layout.tsx',
  'app/layout.jsx',
];

// ── File extensions to include in tree ──────────────────────────────────────

const INCLUDE_EXTS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.json', '.md', '.sql', '.env.example'];
const EXCLUDE_DIRS = ['node_modules', '.next', '.git', 'dist', 'build', '.vercel', 'coverage'];

// ── Main ─────────────────────────────────────────────────────────────────────

console.error(`\n[gather-context] Fetching context for: ${repo}\n`);

// Get default branch
const repoInfo = await ghGet(`/repos/${repo}`);
const branch = repoInfo.default_branch || 'main';

console.error(`[gather-context] Branch: ${branch}`);

// Get full tree
let tree;
try {
  tree = await getTree(repo, branch);
} catch (e) {
  console.error(`[gather-context] Failed to get tree: ${e.message}`);
  process.exit(1);
}

// Filter tree to relevant files
const filteredTree = tree.filter(item => {
  if (item.type !== 'blob') return false;
  if (EXCLUDE_DIRS.some(d => item.path.includes(`/${d}/`) || item.path.startsWith(`${d}/`))) return false;
  if (!INCLUDE_EXTS.some(ext => item.path.endsWith(ext))) return false;
  if (specificPaths) return specificPaths.some(p => item.path.startsWith(p));
  return true;
});

// Build directory structure
const dirs = new Set();
filteredTree.forEach(f => {
  const parts = f.path.split('/');
  for (let i = 1; i < parts.length; i++) {
    dirs.add(parts.slice(0, i).join('/'));
  }
});

// Get contents for always-fetch files
console.error(`[gather-context] Fetching key files...`);
const keyFileContents = {};
for (const path of ALWAYS_FETCH) {
  if (filteredTree.find(f => f.path === path) || tree.find(f => f.path === path)) {
    console.error(`  → ${path}`);
    keyFileContents[path] = await getFileContent(repo, path);
  }
}

// ── Output ──────────────────────────────────────────────────────────────────

const output = [];

output.push(`# Codebase Context: ${repo}`);
output.push(`Branch: ${branch} | Fetched: ${new Date().toISOString()}`);
output.push('');

// Directory structure
output.push('## Directory Structure');
output.push('```');
// Simple tree rendering
const treeLines = filteredTree
  .slice(0, 200) // cap at 200 files
  .map(f => f.path);
output.push(treeLines.join('\n'));
output.push('```');
output.push('');

// Key file contents
output.push('## Key Files');
output.push('');
for (const [path, content] of Object.entries(keyFileContents)) {
  output.push(`### \`${path}\``);
  output.push('```');
  // Truncate very long files
  const lines = content.split('\n');
  if (lines.length > 100) {
    output.push(lines.slice(0, 100).join('\n'));
    output.push(`... [truncated — ${lines.length - 100} more lines]`);
  } else {
    output.push(content);
  }
  output.push('```');
  output.push('');
}

output.push('## Summary Stats');
output.push(`- Total files in tree: ${filteredTree.length}`);
output.push(`- Key files fetched: ${Object.keys(keyFileContents).length}`);
output.push('');

const result = output.join('\n');
process.stdout.write(result);

console.error(`\n[gather-context] Done. Context length: ${result.length} chars`);
