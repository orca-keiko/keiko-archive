/**
 * Tavily Search Library
 */

const TAVILY_API_KEY = process.env.TAVILY_API_KEY;
const TAVILY_ENDPOINT = 'https://api.tavily.com/search';

export async function searchTavily(query, options = {}) {
  if (!TAVILY_API_KEY) {
    // Fallback: return empty results if no API key
    console.log('  ⚠️ TAVILY_API_KEY not set, using mock data');
    return { results: generateMockResults(query) };
  }
  
  const body = {
    api_key: TAVILY_API_KEY,
    query: query,
    max_results: options.maxResults || 5,
    search_depth: options.searchDepth || 'basic',
    include_domains: options.includeDomains || [],
    exclude_domains: options.excludeDomains || []
  };
  
  const res = await fetch(TAVILY_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  
  if (!res.ok) {
    throw new Error(`Tavily error: ${res.status}`);
  }
  
  return res.json();
}

function generateMockResults(query) {
  // Mock results for development/testing
  return [
    {
      title: `Discussion about ${query}`,
      url: 'https://news.ycombinator.com/item?id=40000000',
      content: 'This is a trending topic in AI automation. Users are looking for tools that integrate with their existing workflows.',
      score: 0.95
    },
    {
      title: `Reddit: How do you automate ${query}?`,
      url: 'https://reddit.com/r/selfhosted/comments/abc123',
      content: 'Community discussion about self-hosted AI agents and automation tools.',
      score: 0.87
    }
  ];
}
