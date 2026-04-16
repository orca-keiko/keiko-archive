---
name: cortex-blog-writer
description: Write one blog post per day for the Cortex blog. Each post demonstrates real value by including a concrete recommendation and a free downloadable OpenClaw skill published to the public GitHub repo (thenatechambers/openclaw-skills-repo). Blog posts drive Cortex lead gen via SEO and community sharing. Use when Nate asks to write a blog post, draft Cortex content, create a skill for the public repo, or when the daily content cron fires.
---

# Cortex Blog Writer Skill

## Purpose

Produce one Cortex blog post per day that:
1. Solves a real problem for AI/OpenClaw users
2. Includes a free, downloadable skill hosted on GitHub
3. Demonstrates Cortex's approach and builds brand authority
4. Is optimized for organic discovery (SEO + community sharing)

## Reference

- **`workspace/cortex-content-engine/research-log/YYYY-MM-DD.md`** — today's top content angles (from `cortex-research` skill)
- **`workspace/cortex-content-engine/PLAN.md`** — the content calendar
- **`workspace/orca/cortex-frameworks.md`** — the 8 architectural frameworks that define Cortex's approach. Use these to:
  - Frame blog topics (e.g., "Why Database Memory Beats Flat Files" teaches Framework 2)
  - Differentiate Cortex's approach from competitors
  - Ground recommendations in architectural principles, not just tools

**Model blog:** https://www.get-ryze.ai/blog — especially posts like "7 OpenClaw Skills for Paid Media". Notice: specific skill names, practical steps, immediate value, clear download CTA.

## Workflow

### Step 1: Pick Topic
From today's research log or the content calendar seed. Confirm angle: there must be:
- A concrete problem to solve
- A skill that can be built and published today
- A recommendation (tool, pattern, workflow) that readers can use immediately

### Step 2: Build the Skill First
Before writing the post, create the skill it references. This ensures the recommendation is real and testable.

```bash
# Clone or pull the public skills repo
cd /tmp
git clone https://github.com/thenatechambers/openclaw-skills-repo.git skills-repo 2>/dev/null \
  || (cd skills-repo && git pull)

# Create skill directory
mkdir -p /tmp/skills-repo/skills/[skill-name]
```

Skill structure:
```
skills-repo/skills/[skill-name]/
├── SKILL.md    (required: frontmatter + instructions)
└── scripts/    (optional: helper scripts)
```

Follow the skill-creator skill guidelines for SKILL.md quality. Keep it under 300 lines.

Push the skill:
```bash
cd /tmp/skills-repo
git config user.email "keiko@goorca.ai"
git config user.name "Keiko Atlas"
git add skills/[skill-name]/
git commit -m "Add [skill-name] skill"
GIT_SSH_COMMAND="ssh -i ~/.ssh/keiko_github -o StrictHostKeyChecking=no" git push
```

⚠️ If SSH push fails, use HTTPS with GITHUB_TOKEN_PERSONAL (load via `workspace/bootstrap/load-secrets.mjs`).

Get the direct GitHub URL:
`https://github.com/thenatechambers/openclaw-skills-repo/tree/main/skills/[skill-name]`

### Step 3: Write the Blog Post

Output to: `workspace/cortex-content-engine/blog-queue/YYYY-MM-DD-[slug].md`

**Format:**
```markdown
---
title: [Post title]
slug: [url-slug]
date: YYYY-MM-DD
skill_github_url: https://github.com/thenatechambers/openclaw-skills-repo/tree/main/skills/[skill-name]
tags: [relevant tags]
---

# [Title]

[Hook: 1–2 sentence description of the pain point]

## The Problem

[2–3 paragraphs. Be specific. Use community quotes from research log if available.]

## The Skill: [Skill Name]

[Explain what the skill does and why it works.]

**👉 Download free:** [GitHub link]

## How to Use It

[Step-by-step. Concrete. Short. Code blocks where helpful.]

## The Recommendation

**[Bold recommendation statement]**

[1–2 paragraphs explaining why this is the right approach, what alternatives miss, what Cortex enables.]

## Why This Matters for Cortex Users

[1 paragraph connecting this skill/workflow to the broader Cortex value prop: AI agents that anyone can deploy and use.]

---

*Want to deploy your own AI agent that runs skills like this automatically? [Sign up for Cortex →](https://cortex-pearl.vercel.app)*
```

**Length target:** 600–1,000 words. Scannable. Use headers, bullets, code blocks freely.

### Step 4: Update Blog Queue Index

Append to `workspace/cortex-content-engine/blog-queue/INDEX.md`:
```markdown
| YYYY-MM-DD | [title] | [slug] | [skill github url] | draft/published |
```

### Step 5: Notify Nate

Send a Slack message to #nate-keiko with:
- Post title and 1-sentence summary
- Skill name + GitHub URL
- "Ready for review in blog-queue/"

Nate publishes to the actual Cortex blog (he controls the CMS/site).

## Quality Checklist

Before notifying Nate, verify:
- [ ] Skill actually exists in GitHub repo
- [ ] Recommendation is specific and actionable (not "use AI to help")
- [ ] CTA at bottom links to Cortex signup
- [ ] Post is 600–1,000 words
- [ ] Title is SEO-friendly and interesting (not generic)
- [ ] Includes at least one code block or concrete example

## SEO Tip

Target long-tail keywords: "openclaw skill for [use case]", "how to [do X] with Claude agent", "AI agent for [workflow]". Check search volume mentally — pick angles people are actually searching.
