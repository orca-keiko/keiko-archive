#!/usr/bin/env node
/**
 * Cortex Research Engine
 * Sweeps Reddit, Hacker News for OpenClaw skill ideas
 */

import { searchTavily } from './lib/tavily.mjs';
import { writeFile } from 'fs/promises';

const today = new Date().toISOString().split('T')[0];
const outputPath = `cortex-content-engine/research-log/${today}.md`;

async function sweepReddit() {
  console.log('🔍 Sweeping Reddit for OpenClaw/LLM tool content...');
  
  const queries = [
    'OpenClaw automation skills',
    'LLM agent tools reddit',
    'self-hosted AI agents 2026',
    'local LLM automation ideas',
    'AI agent skills marketplace'
  ];
  
  const results = [];
  for (const query of queries) {
    try {
      const res = await searchTavily(query, { maxResults: 3, includeDomains: ['reddit.com'] });
      results.push(...(res.results || []));
    } catch (e) {
      console.log(`  ⚠️ Reddit query failed: ${query}`);
    }
  }
  
  return results.filter(r => r.url?.includes('reddit.com'));
}

async function sweepHackerNews() {
  console.log('🔍 Sweeping Hacker News for AI/tooling trends...');
  
  const queries = [
    'AI agent frameworks 2026',
    'LLM automation tools',
    'open source AI agents',
    'local LLM integrations'
  ];
  
  const results = [];
  for (const query of queries) {
    try {
      const res = await searchTavily(query, { maxResults: 3, includeDomains: ['news.ycombinator.com'] });
      results.push(...(res.results || []));
    } catch (e) {
      console.log(`  ⚠️ HN query failed: ${query}`);
    }
  }
  
  return results.filter(r => r.url?.includes('news.ycombinator.com'));
}

async function sweepGeneral() {
  console.log('🔍 Sweeping general web for skill ideas...');
  
  const queries = [
    'OpenClaw AI platform',
    'AI agent skill marketplace',
    'automation use cases 2026',
    'productivity AI integrations'
  ];
  
  const results = [];
  for (const query of queries) {
    try {
      const res = await searchTavily(query, { maxResults: 2 });
      results.push(...(res.results || []));
    } catch (e) {
      console.log(`  ⚠️ General query failed: ${query}`);
    }
  }
  
  return results;
}

function extractSkillIdeas(results) {
  const ideas = [];
  const seen = new Set();
  
  for (const r of results) {
    const content = `${r.title} ${r.content || ''}`.toLowerCase();
    
    // Pattern matching for skill ideas
    const patterns = [
      { match: /calendar|scheduling/i, idea: 'Calendar Integration Skill', angle: 'Time Management Automation' },
      { match: /email|gmail|outlook/i, idea: 'Smart Email Assistant', angle: 'Inbox Zero with AI' },
      { match: /slack|discord|teams/i, idea: 'Team Communication Skill', angle: 'AI-Powered Team Coordination' },
      { match: /github|git|code/i, idea: 'Developer Workflow Skill', angle: 'AI Code Review & PR Management' },
      { match: /notion|docs|notes/i, idea: 'Knowledge Base Skill', angle: 'Intelligent Documentation' },
      { match: /scrap|extract|data/i, idea: 'Web Scraping Skill', angle: 'Automated Data Collection' },
      { match: /news|rss|feed/i, idea: 'News Aggregation Skill', angle: 'Personalized News Curation' },
      { match: /social|twitter|linkedin/i, idea: 'Social Media Skill', angle: 'Automated Social Presence' },
      { match: /finance|budget|expense/i, idea: 'Personal Finance Skill', angle: 'AI Money Management' },
      { match: /health|fitness|workout/i, idea: 'Health Tracking Skill', angle: 'Wellness Automation' },
      { match: /travel|flight|hotel/i, idea: 'Travel Planning Skill', angle: 'AI Travel Assistant' },
      { match: /meeting|zoom|call/i, idea: 'Meeting Assistant Skill', angle: 'Intelligent Meeting Notes' },
    ];
    
    for (const p of patterns) {
      if (p.match.test(content) && !seen.has(p.idea)) {
        seen.add(p.idea);
        ideas.push({
          skill: p.idea,
          angle: p.angle,
          source: r.url,
          title: r.title,
          relevance: 'high'
        });
      }
    }
  }
  
  return ideas.slice(0, 5);
}

async function main() {
  console.log('🧠 Cortex Research Engine Starting...\n');
  
  const [reddit, hn, general] = await Promise.all([
    sweepReddit(),
    sweepHackerNews(),
    sweepGeneral()
  ]);
  
  const allResults = [...reddit, ...hn, ...general];
  const skillIdeas = extractSkillIdeas(allResults);
  
  // Generate report
  const report = `# Cortex Research Log — ${today}

## Sources Swept
- Reddit: ${reddit.length} results
- Hacker News: ${hn.length} results  
- General Web: ${general.length} results

## Top Content Angles

${skillIdeas.map((idea, i) => `### ${i + 1}. ${idea.angle}
**Skill Idea:** ${idea.skill}
**Source:** [${idea.title}](${idea.source})
**Relevance:** ${idea.relevance}
`).join('\n')}

## Raw Findings

### Reddit
${reddit.map(r => `- [${r.title}](${r.url})`).join('\n') || '- No results'}

### Hacker News
${hn.map(r => `- [${r.title}](${r.url})`).join('\n') || '- No results'}

### General Web
${general.map(r => `- [${r.title}](${r.url})`).join('\n') || '- No results'}

---
*Generated by Cortex Research Engine*
`;

  await writeFile(outputPath, report);
  console.log(`\n✅ Research logged to: ${outputPath}`);
  console.log(`\n📊 Top Angle: ${skillIdeas[0]?.angle || 'General AI Automation'}`);
  
  // Output summary for blog writer
  console.log('\n=== CORTEX_OUTPUT ===');
  console.log(JSON.stringify({
    topAngle: skillIdeas[0] || { angle: 'AI-Powered Automation', skill: 'General Purpose Skill' },
    allIdeas: skillIdeas,
    researchPath: outputPath
  }));
}

main().catch(console.error);
