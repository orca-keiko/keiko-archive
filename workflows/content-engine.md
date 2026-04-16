# Content Engine Workflow

## Purpose

Daily content generation pipeline for Cortex blog and LinkedIn.

## Trigger

- **Schedule:** 4:00 PM PT daily (cortex-daily-content cron)
- **Manual:** User requests "run content engine"

## Pipeline

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Research  │────▶│  Analyze    │────▶│   Draft     │────▶│  Publish    │
│   (HN/Reddit│     │  & Select   │     │   Content   │     │  & Notify   │
│   X/Twitter)│     │   Angle     │     │             │     │             │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
      │                    │                   │                   │
      ▼                    ▼                   ▼                   ▼
  Save to:             Top angle          Blog post +        Slack alert
  research-log/        by engagement      free skill         GitHub push
                       score              to repo
```

## Research Phase

### Sources
1. **Hacker News** — AI agent discussions
2. **Reddit** — r/SideProject, r/LocalLLaMA, r/selfhosted
3. **X/Twitter** — OpenClaw mentions
4. **GitHub** — OpenClaw repo activity
5. **YouTube** — Relevant tutorials

### Extraction
- Top posts by engagement
- Pain points and questions
- Competitor mentions
- Feature requests

## Analysis Phase

### Scoring
```javascript
score = (upvotes * 0.4) + 
        (comments * 0.3) + 
        (recency * 0.2) + 
        (relevance * 0.1)
```

### Selection Criteria
- High engagement
- Solvable with OpenClaw
- Aligns with Cortex positioning
- Has code/tutorial potential

## Drafting Phase

### Blog Post Structure
```markdown
# Title (SEO optimized)

Hook — Relatable pain point
Problem — Why it matters
Solution — Step-by-step
Code — Working example
CTA — Try Cortex
```

### Skill Publishing
- Create skill in `skills-ready/`
- Test locally
- Push to GitHub
- Link in blog post

## Delivery Phase

### Outputs
1. Research log: `research-log/YYYY-MM-DD.md`
2. Blog post: `blog-queue/YYYY-MM-DD-title.md`
3. Skill: Published to GitHub
4. Notification: Slack #nate-keiko

## Metrics

| Metric | Target |
|--------|--------|
| Research time | < 30 min |
| Draft time | < 45 min |
| Posts/week | 5-7 |
| Skill accuracy | 100% |

## Troubleshooting

### No Research Found
- Check source availability
- Verify API keys
- Expand search terms

### Low Quality Angle
- Lower engagement threshold
- Broaden search
- Use backup topics

### Skill Won't Publish
- Check GitHub token
- Verify repo permissions
- Review skill structure
