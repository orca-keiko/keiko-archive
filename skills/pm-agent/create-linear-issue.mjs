#!/usr/bin/env node
/**
 * create-linear-issue.mjs
 * Creates a Linear issue in the Cortex team with a PRD as the description.
 *
 * Usage:
 *   node create-linear-issue.mjs --title "Title" --prd /path/to/prd.md [--project "Project Name"] [--label feature|bug|improvement] [--devin]
 *   echo "PRD content..." | node create-linear-issue.mjs --title "Title" [--project "Project Name"]
 *
 * Options:
 *   --title     Issue title (required)
 *   --prd       Path to PRD markdown file (or pipe via stdin)
 *   --project   Project name to add issue to (will create if doesn't exist)
 *   --label     Label: feature, bug, improvement (default: feature)
 *   --devin     Also add "Devin" label
 *   --priority  0=No priority, 1=Urgent, 2=High, 3=Medium, 4=Low (default: 3)
 *   --state     State name: Todo, Backlog, In Progress (default: Todo)
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKSPACE = join(__dirname, '..', '..');

// Load secrets
if (!process.env.LINEAR_SECRET_TOKEN) {
  await import(join(WORKSPACE, 'bootstrap', 'load-secrets.mjs'));
}

const TOKEN = process.env.LINEAR_SECRET_TOKEN;

// ── Constants ─────────────────────────────────────────────────────────────────

const CORTEX_TEAM_ID = '7f9d20a2-d7e2-4220-ab57-a46c369a353b';

const STATE_IDS = {
  'Backlog':      'ba1d4722-45ac-4221-b436-aaf582106542',
  'Todo':         '3b468ac5-87b9-4d7e-b417-dbbaa2b4c105',
  'In Progress':  '0f26f5d5-9fff-463c-a54a-4997a3e35d03',
  'In Review':    'ca5d0ea1-9a82-4815-9ee7-b2548b61f9d1',
  'Done':         'cd41b7e9-f772-45b4-bef2-23f622e4fe96',
};

const LABEL_IDS = {
  'feature':     '4bdffb65-7a47-4deb-8ff6-35c650777f70',
  'bug':         '8d88999e-8276-42c9-be60-77d8a7cc1bad',
  'improvement': '2f122b65-a70a-4baa-9836-6c9d493e27d6',
  'devin':       'b38eab66-6a72-4f2c-ab5f-d26ba0974978',
};

// ── Args ──────────────────────────────────────────────────────────────────────

function getArg(name) {
  const args = process.argv.slice(2);
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 ? args[idx + 1] : null;
}

function hasFlag(name) {
  return process.argv.includes(`--${name}`);
}

const title = getArg('title');
if (!title) {
  console.error('Error: --title is required');
  process.exit(1);
}

const prdPath = getArg('prd');
const projectName = getArg('project');
const labelName = getArg('label') || 'feature';
const priorityStr = getArg('priority') || '3';
const stateName = getArg('state') || 'Todo';
const includeDevin = hasFlag('devin');

// ── Read PRD content ──────────────────────────────────────────────────────────

let prdContent = '';
if (prdPath) {
  prdContent = readFileSync(prdPath, 'utf-8');
} else {
  // Read from stdin
  try {
    prdContent = readFileSync('/dev/stdin', 'utf-8');
  } catch (e) {
    // No stdin — create a placeholder
    prdContent = `# ${title}\n\n*PRD content to be added.*`;
  }
}

// ── Linear API ────────────────────────────────────────────────────────────────

async function linearQuery(query, variables = {}) {
  const res = await fetch('https://api.linear.app/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) {
    throw new Error(`Linear API error: ${json.errors.map(e => e.message).join(', ')}`);
  }
  return json.data;
}

// ── Get or create project ─────────────────────────────────────────────────────

let projectId = null;

if (projectName) {
  // Check for existing project
  const projectsData = await linearQuery(`
    query {
      team(id: "${CORTEX_TEAM_ID}") {
        projects { nodes { id name } }
      }
    }
  `);
  
  const existing = projectsData.team.projects.nodes.find(
    p => p.name.toLowerCase() === projectName.toLowerCase()
  );
  
  if (existing) {
    projectId = existing.id;
    console.error(`[linear] Using existing project: ${existing.name} (${existing.id})`);
  } else {
    // Create project
    console.error(`[linear] Creating new project: ${projectName}`);
    const createProject = await linearQuery(`
      mutation CreateProject($input: ProjectCreateInput!) {
        projectCreate(input: $input) {
          success
          project { id name url }
        }
      }
    `, {
      input: {
        name: projectName,
        teamIds: [CORTEX_TEAM_ID],
      }
    });
    
    if (!createProject.projectCreate.success) {
      console.error('[linear] Failed to create project');
      process.exit(1);
    }
    
    projectId = createProject.projectCreate.project.id;
    console.error(`[linear] Created project: ${projectName} (${projectId})`);
  }
}

// ── Build label IDs ────────────────────────────────────────────────────────────

const labelIds = [];
if (LABEL_IDS[labelName]) labelIds.push(LABEL_IDS[labelName]);
if (includeDevin) labelIds.push(LABEL_IDS.devin);

// ── Create issue ──────────────────────────────────────────────────────────────

const stateId = STATE_IDS[stateName] || STATE_IDS['Todo'];
const priority = parseInt(priorityStr);

console.error(`[linear] Creating issue: "${title}"`);

const issueData = await linearQuery(`
  mutation CreateIssue($input: IssueCreateInput!) {
    issueCreate(input: $input) {
      success
      issue {
        id
        identifier
        title
        url
        state { name }
        project { name }
        labels { nodes { name } }
      }
    }
  }
`, {
  input: {
    title,
    description: prdContent,
    teamId: CORTEX_TEAM_ID,
    stateId,
    priority,
    ...(projectId ? { projectId } : {}),
    ...(labelIds.length > 0 ? { labelIds } : {}),
  }
});

if (!issueData.issueCreate.success) {
  console.error('[linear] Failed to create issue');
  process.exit(1);
}

const issue = issueData.issueCreate.issue;

// ── Output ────────────────────────────────────────────────────────────────────

const result = {
  id: issue.id,
  identifier: issue.identifier,
  title: issue.title,
  url: issue.url,
  state: issue.state.name,
  project: issue.project?.name || null,
  labels: issue.labels.nodes.map(l => l.name),
};

console.log(JSON.stringify(result, null, 2));
console.error(`\n[linear] ✅ Issue created: ${issue.identifier} — ${issue.url}`);
