#!/usr/bin/env node
/**
 * Research sweep for Cortex content engine
 * Uses Tavily API to search for OpenClaw and AI agent topics
 */

import { searchTavily } from '../scripts/lib/tavily.mjs';

const QUERIES = [
  'OpenClaw AI agent skills use cases 2025',
  'AI agent automation problems pain points founders',
  'Claude AI agent workflow automation Reddit',
  'Hacker News AI agents personal automation',
  'AI agent meeting notes transcription',
  'AI agent email management productivity',
  'self-hosted AI agents open source 2025',
  'LLM agent memory persistent context'
];

async function main() {
  console.log('🔍 Running Cortex research sweep...\n');
  
  const allResults = [];
  
  for (const query of QUERIES) {
    console.log(`\n📡 Query: ${query}`);
    try {
      const data = await searchTavily(query, { 
        maxResults: 5, 
        searchDepth: 'advanced' 
      });
      
      if (data.results) {
        for (const r of data.results.slice(0, 3)) {
          console.log(`  [${(r.score || 0).toFixed(2)}] ${r.title}`);
          console.log(`  ${(r.content || '').substring(0, 200)}...`);
          console.log();
          
          allResults.push({
            query,
            title: r.title,
            url: r.url,
            content: r.content,
            score: r.score
          });
        }
      }
    } catch (err) {
      console.log(`  ⚠️ Error: ${err.message}`);
    }
  }
  
  // Output JSON for further processing
  console.log('\n---JSON_RESULTS---');
  console.log(JSON.stringify(allResults, null, 2));
}

main().catch(console.error);
