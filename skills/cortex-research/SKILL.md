---
name: cortex-research
description: Daily deep research session for the Cortex content and lead gen engine. Searches X/Twitter (full threads), Reddit (full post + top comments), Hacker News, RyzeAI blog, OpenClaw GitHub, and YouTube for OpenClaw skill ideas, AI agent pain points, and content angles. Runs a distillation pass that routes findings to blog topics, internal ORCA improvements, Cortex product ideas, and Supabase memory. Logs everything to cortex-content-engine/research-log/YYYY-MM-DD.md. Use when Nate asks to run daily research, find content ideas for Cortex, or when the daily cortex-daily-content cron fires.
---

# Cortex Daily Research Skill

## Purpose

Run a deep daily research sweep to surface:
- Skill ideas (problems people need solved by an OpenClaw skill)
- Blog content angles backed by real user language
- Internal ORCA improvement opportunities
- Cortex product ideas worth ticketing
- Competitive intelligence

**Key principle:** Read the *content*, not just the titles. The signal is in comments and full threads.

## Reference

See **`workspace/orca/cortex-frameworks.md`** — the 8 architectural frameworks that define Cortex's approach to agent memory, provisioning, and multi-tenancy. Use these as a lens when evaluating:
- **Product Ideas:** Does this align with our frameworks (e.g., Database > Files, Recursive Learning, QMD Pattern)?
- **Blog Topics:** Can we teach a framework as a solution to a user pain point?
- **Internal Improvements:** Does this reinforce our architectural principles?

---

## Phase 1: Source Sweep

### Source 1: Tavily Web Search — Quick Intelligence

Use Tavily for fast, structured web searches before deeper dives. Returns clean JSON with source URLs.

```bash
# Quick prospect or topic research
curl -s -X POST "https://api.tavily.com/search" \
  -H "Content-Type: application/json" \
  -d '{
    "api_key": "'$TAVILY_API_KEY'",
    "query": "OpenClaw AI agent use cases 2025",
    "max_results": 5,
    "search_depth": "basic"
  }' | python3 -c "
import sys, json
data = json.load(sys.stdin)
for r in data.get('results', []):
    print(f\"[{r.get('score',0):.2f}] {r['title']}\")
    print(f\"  {r['url']}\")
    print(f\"  {r.get('content','')[:200]}...\")
    print()
"
```

**When to use Tavily:**
- Competitor intelligence (fast company/news lookup)
- Validating blog angles ("what's already been written about X")
- Prospect research before calls
- Quick answers that don't need full page scraping

**When NOT to use Tavily:**
- Deep thread/comment reading (use Reddit/HN APIs directly)
- Full article extraction (use browser or APIs)

---

### Source 2: Reddit — Full Thread Reading

Read top posts AND their comments. The comments are where the real pain lives.

```bash
# Fetch posts + comments from target subreddits
for sub in OpenClawUseCases openclaw sysadmin ClaudeAI AIAssistants LocalLLaMA SideProject entrepreneur; do
  echo "=== r/$sub ==="
  curl -s "https://www.reddit.com/r/$sub/hot.json?limit=10" \
    -H "User-Agent: CorteXResearchBot/1.0" \
    | python3 -c "
import sys, json
data = json.load(sys.stdin)
for p in data['data']['children'][:5]:
    d = p['data']
    print(f\"[{d.get('score',0)}↑] {d['title']}\")
    if d.get('selftext'): print(f\"  Body: {d['selftext'][:300]}\")
    print(f\"  Comments: {d.get('num_comments',0)} | URL: reddit.com{d['permalink']}\")
"
done
```

For posts with >20 comments and relevance to AI agents/automation, fetch top comments:
```bash
# Replace SUBREDDIT and POSTID
curl -s "https://www.reddit.com/r/SUBREDDIT/comments/POSTID.json?limit=10&sort=top" \
  -H "User-Agent: CorteXResearchBot/1.0" \
  | python3 -c "
import sys, json
data = json.load(sys.stdin)
comments = data[1]['data']['children']
for c in comments[:5]:
    if c['kind'] == 't1':
        print(c['data']['body'][:400])
        print('---')
"
```

**What to extract:** exact phrases people use to describe their pain. These become blog hooks and copy.

### Source 3: Hacker News — Full Story + Comments

```bash
# Search for relevant stories
for query in "openclaw" "AI+agent" "claude+agent" "personal+AI"; do
  curl -s "https://hn.algolia.com/api/v1/search_by_date?query=${query}&tags=story&hitsPerPage=5" \
    | python3 -c "
import sys, json
data = json.load(sys.stdin)
for h in data['hits']:
    print(f\"[{h.get('points',0)}pt | {h.get('num_comments',0)} comments] {h['title']}\")
    print(f\"  {h.get('url','')}\")
"
  echo ""
done

# For high-point stories, read comments via HN API
# GET https://hacker-news.firebaseio.com/v0/item/{id}.json
```

### Source 4: X / Twitter — Full Threads

Use the `x-tweet-fetcher` skill to read full threads (not just search snippets):

```
Search: #OpenClaw, openclaw, "ai agent" skill, "claude agent", "personal AI"
For each relevant tweet: fetch the full thread for context
Extract: what problem they're trying to solve, what's frustrating them, exact language they use
```

### Source 5: OpenClaw GitHub

```bash
# New issues (user pain points and feature requests)
curl -s "https://api.github.com/repos/openclaw/openclaw/issues?state=open&sort=created&per_page=10" \
  -H "Authorization: token $GITHUB_TOKEN" \
  | python3 -c "
import sys, json
issues = json.load(sys.stdin)
for i in issues:
    print(f\"#{i['number']} [{','.join(l['name'] for l in i.get('labels',[]))}] {i['title']}\")
    if i.get('body'): print(f\"  {i['body'][:200]}\")
" 2>/dev/null || echo "(GitHub rate limited or no access)"

# Recent changelog / releases
curl -s "https://api.github.com/repos/openclaw/openclaw/releases?per_page=3" \
  -H "Authorization: token $GITHUB_TOKEN" \
  | python3 -c "
import sys, json
releases = json.load(sys.stdin)
for r in releases:
    print(f\"v{r['tag_name']}: {r['name']}\")
    print(f\"  {r.get('body','')[:300]}\")
" 2>/dev/null
```

### Source 6: YouTube — OpenClaw / AI Agent Videos

Use the `youtube-watcher` skill on relevant videos. Search YouTube for:
- "openclaw tutorial"
- "claude ai agent"
- "personal AI assistant setup"
- "AI agent for founders"

For any video with >1K views: extract the transcript, identify the key use cases demonstrated, note any pain points the creator mentions.

### Source 7: RyzeAI Blog + Competitors

```bash
curl -sL "https://www.get-ryze.ai/blog" | python3 -c "
import sys, re
html = sys.stdin.read()
titles = re.findall(r'<h[123][^>]*>([^<]{10,120})</h[123]>', html)
for t in titles[:10]: print(t.strip())
"
```

For any new post since yesterday: read the full post, extract the skill they're building around, and note the content angle (for differentiation, not copying).

### Source 7: OpenClaw Discord (when access is configured)

Read the past 24h of messages in key channels:
- `#skills` — skill requests, new releases
- `#help` / `#support` — user pain points
- `#general` — community discussions

Store Discord bot token as `DISCORD_BOT_TOKEN` in env. Read via Discord API:
```bash
curl -s "https://discord.com/api/v10/channels/CHANNEL_ID/messages?limit=50" \
  -H "Authorization: Bot $DISCORD_BOT_TOKEN"
```

---

## Phase 2: Distillation

After the sweep, classify every finding into one of four buckets:

| Bucket | Criteria | Destination |
|--------|----------|-------------|
| **Blog Topic** | Problem that a skill could solve, real user language available | `research-log` → `cortex-blog-writer` |
| **Internal ORCA Improvement** | Pattern or workflow that would help our own ops/CS/revenue | Note for Keiko to implement |
| **Cortex Product Idea** | Feature/gap that would make Cortex better | Create Linear ticket via `orca-devops-agent` |
| **Memory Fact** | Something worth knowing long-term (competitor move, platform change, user insight) | Supabase memory via `memory-write.mjs` |

### Distillation output format

For each finding:
```
FINDING: [one-line description]
SOURCE: [reddit/hn/twitter/github/youtube/discord]
BUCKET: [Blog Topic / Internal Improvement / Product Idea / Memory Fact]
SIGNAL: [quote or paraphrase of the user language that surfaced it]
ACTION: [specific next step]
```

---

## Phase 3: Research Log

Write to `workspace/cortex-content-engine/research-log/YYYY-MM-DD.md`:

```markdown
# Cortex Research Log — YYYY-MM-DD

## 🏆 Top Blog Topics (ranked by signal strength)
1. **[Skill idea]** — [Problem statement in user's own words if possible]
   Signal: "[exact quote or paraphrase]" — r/ClaudeAI
   
## 🔧 Internal ORCA Improvements
- [Improvement]: [What to implement]

## 🎯 Cortex Product Ideas
- [Idea]: [User pain point → product feature]

## 🔍 Competitor Intelligence  
- RyzeAI: [new posts, skill releases]
- Other: [notable moves]

## 💾 Memory Facts Written
- [fact stored]

## 📌 High-Value Sources Today
- [URL] — [why it was valuable]
```

---

## Phase 4: After Research

1. Write top 2–3 skill ideas to Supabase memory:
```bash
node workspace/scripts/memory-write.mjs \
  --content "Blog topic: [title] — [problem from research, user language]" \
  --tier stable --scope company --tags "cortex-research,blog-ideas"
```

2. For any Cortex product ideas found, create a brief in `workspace/prds/` and tag for `orca-devops-agent`

3. Surface top content angle to `cortex-blog-writer` as the day's topic

4. Send a 2-sentence research summary to Nate in #nate-keiko only if something exceptional or urgent was found (competitor released something major, a user pain point is particularly acute, etc.). Otherwise: silent.
