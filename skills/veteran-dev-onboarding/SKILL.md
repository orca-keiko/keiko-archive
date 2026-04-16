---
name: veteran-dev-onboarding
description: Onboarding skill for experienced developers (50-80 years old) returning to coding via AI agents. Skip the framework treadmill—jump straight to building with Claude Code as your pair programmer. Includes project templates, simplified workflows, and gentle re-introduction to modern development.
version: 1.0.0
author: cortex
tags: [onboarding, veteran-developers, ai-assisted-coding, claude-code, framework-free]
---

# Veteran Developer Onboarding Skill

**For developers who remember when code was simple.**

You stopped coding because the industry turned into a treadmill of frameworks, build tools, and complexity for complexity's sake. Now AI agents like Claude Code are bringing experienced developers back—and you don't need to relearn everything.

## What This Skill Does

This skill helps veteran developers:
1. **Skip the framework fatigue** — build with vanilla languages, minimal dependencies
2. **Use Claude Code as your pair programmer** — it remembers the syntax so you don't have to
3. **Start with familiar patterns** — procedural code, simple file structures, clear logic
4. **Deploy without DevOps** — single-command publishing to modern hosts

## The Philosophy: Your Expertise Still Matters

You've forgotten the syntax. You don't know React hooks or Rust borrow checkers. **That doesn't matter anymore.**

Your architectural judgment, debugging intuition, and understanding of what actually needs to be built—that's still there. Claude Code handles the syntax. You handle the decisions.

As one 60-year-old developer put it:
> "It's like programming with a couple of buddies. Occasionally they goof off and wreck everything, but we put it back together."

## Quick Start (5 Minutes)

### Step 1: Set Up Claude Code

Install Claude Code CLI:
```bash
npm install -g @anthropic-ai/claude-code
claude
```

### Step 2: Create Your First Project

Create a simple project structure (no frameworks):

```bash
mkdir my-project && cd my-project
echo '# My Project' > README.md
```

Start Claude Code:
```bash
claude
```

### Step 3: Build Something Real

Tell Claude what you want to build in plain English:

> "I want to build a web app that takes a CSV of my expenses and shows me a pie chart of spending by category. Use vanilla JavaScript and HTML—no frameworks."

Claude will:
- Create the HTML file
- Write the JavaScript
- Handle the CSV parsing
- Generate the chart (using a simple CDN library)
- Set up a local server to test

### Step 4: Deploy in One Command

```bash
# Install Vercel CLI once
npm install -g vercel

# Deploy
cd my-project && vercel --yes
```

Your app is live. No Docker. No Kubernetes. No CI/CD pipelines.

## Project Templates

### Template 1: Simple Web App (HTML + Vanilla JS)

```
project/
├── index.html          # Single HTML file
├── styles.css          # Vanilla CSS
├── app.js              # Your logic
└── README.md           # What this does
```

**Best for:** Dashboards, calculators, utilities, data viewers

### Template 2: Python Script + Web UI

```
project/
├── app.py              # Flask/FastAPI backend
├── templates/
│   └── index.html      # Simple templates
├── static/
│   └── style.css
└── requirements.txt
```

**Best for:** Data processing, file conversion, automation with a UI

### Template 3: Static Site (Just HTML)

```
project/
├── index.html
├── about.html
├── contact.html
└── style.css
```

**Best for:** Landing pages, portfolios, documentation

## Working with Claude Code: A Minimal Workflow

### Pattern 1: Describe, Don't Code

**Old way:**
```javascript
// You write every line, debug syntax errors
const fetchData = async () => {
  const res = await fetch('/api/data');
  const data = await res.json();
  return data;
};
```

**New way:**
> "Add a function that fetches data from /api/data and returns it"

Claude writes it. You review it. If it's wrong, say: "Use XMLHttpRequest instead—I'm more familiar with that."

### Pattern 2: Iterative Refinement

Start simple. Add complexity only when needed.

1. "Build a page with a form"
2. "Make it save to a file"
3. "Add validation"
4. "Style it so it doesn't look like 1998"

Each step is a conversation. You don't need to hold the whole architecture in your head.

### Pattern 3: Debug by Conversation

When something breaks:

> "It's not working. The console says 'undefined is not a function' on line 42."

Claude will:
- Read the code
- Identify the issue
- Explain what went wrong (in terms you'll understand)
- Fix it

You don't need to remember what `.bind(this)` does. Just describe the symptom.

## Common Patterns (Copy-Paste Ready)

### Reading a File (Browser)

```javascript
// Ask Claude: "Add a file input that reads CSV and shows the contents"
// Claude generates this:

document.getElementById('fileInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  const reader = new FileReader();
  reader.onload = (event) => {
    const text = event.target.result;
    console.log(text); // Your CSV as text
  };
  reader.readAsText(file);
});
```

### Making an HTTP Request

```javascript
// Ask Claude: "Fetch data from an API and display it"
// Claude generates this:

fetch('https://api.example.com/data')
  .then(response => response.json())
  .then(data => {
    document.getElementById('output').innerText = JSON.stringify(data, null, 2);
  });
```

### Saving Data (Simple)

```javascript
// Ask Claude: "Save this data to localStorage"
// Claude generates this:

localStorage.setItem('myData', JSON.stringify(myData));

// And to retrieve:
const saved = JSON.parse(localStorage.getItem('myData') || '{}');
```

## What You DON'T Need to Learn

| Skip This | Why | What To Do Instead |
|-----------|-----|-------------------|
| React/Vue/Angular | Component lifecycles, state management headaches | Vanilla JS with simple DOM manipulation |
| Webpack/Vite/Rollup | Build configuration hell | Single HTML files, CDN scripts, or Claude handles it |
| TypeScript | Type definitions, interfaces, generics | Plain JavaScript—Claude catches errors |
| Docker/Kubernetes | Container orchestration for a simple app | `vercel` or `python app.py` |
| CI/CD pipelines | YAML configurations, GitHub Actions | Deploy from CLI when ready |
| Modern CSS (Grid/Flexbox intricacies) | Complex layout systems | Ask Claude: "Make this look decent" |
| npm dependency hell | 1000 packages for a todo app | Zero dependencies, or Claude picks stable ones |

## Deployment Options (Simplest First)

### Option 1: Vercel (Easiest)

```bash
npm install -g vercel
cd my-project
vercel --yes
```

- Drag-and-drop works too
- Free tier generous
- HTTPS, CDN, preview deployments included

### Option 2: GitHub Pages (Free, Forever)

1. Push code to GitHub
2. Settings → Pages → Deploy from main branch
3. Your site is live at `username.github.io/repo-name`

### Option 3: Netlify Drop (Drag & Drop)

1. Go to netlify.com
2. Drag your project folder onto the page
3. Site is live instantly

### Option 4: Traditional Hosting (FTP)

If you have old-school hosting:

```bash
# Ask Claude to set this up
# It generates a deploy script using lftp or rsync
```

## Troubleshooting Common Issues

### "Claude generated code I don't understand"

**Say:** "Explain this code to me like I'm experienced but haven't kept up with modern JavaScript."

Claude will translate:
- `const { data } = await fetch(...)` → "This extracts the data property from the response object"
- Arrow functions → "Shorter way to write functions, works the same"
- `async/await` → "Cleaner way to handle asynchronous operations, like callbacks but readable"

### "The code doesn't work in my old browser"

**Say:** "Make this compatible with older browsers."

Claude will:
- Replace modern syntax with ES5 equivalents
- Add polyfills if needed
- Test the approach

### "I want to use jQuery"

**Say:** "Use jQuery for this—I know it well."

Claude will generate jQuery code. Your existing knowledge is valid. Modern isn't always better.

## Sample Projects to Rebuild

Pick one. Start here.

1. **Personal Expense Tracker**
   - Input: CSV of bank transactions
   - Output: Pie chart by category
   - Skills: File reading, data parsing, chart library

2. **Bookmark Manager**
   - Store URLs with tags
   - Search and filter
   - Export to HTML

3. **Family Photo Gallery**
   - Display images from a folder
   - Simple lightbox view
   - Sort by date

4. **Recipe Box**
   - Add/edit recipes
   - Scale servings
   - Print-friendly view

5. **That Project From 1985**
   - You know the one
   - The idea that never got built
   - Now it can be

## Advanced: When You Want More

### Adding a Database (Simple)

Use SQLite—it's a file, not a server:

```python
import sqlite3
conn = sqlite3.connect('data.db')
# Claude writes the schema and queries
```

### Adding Authentication (Simple)

Use Clerk or Auth0—drop-in scripts:

```html
<script src="https://clerk.your-app.com/script.js"></script>
<!-- Claude configures the rest -->
```

### Adding Payments (Simple)

Use Stripe Checkout—hosted payment page:

```javascript
// Claude generates this
const stripe = Stripe('your-key');
stripe.redirectToCheckout({ sessionId: '...' });
```

## Resources

- **Claude Code Documentation:** https://docs.anthropic.com/en/docs/claude-code
- **Vercel Deployment Guide:** https://vercel.com/docs/concepts/deployments/overview
- **MDN Web Docs:** https://developer.mozilla.org (comprehensive reference)
- **Can I Use:** https://caniuse.com (browser compatibility)

## The Mindset Shift

**You are not a junior developer.**

You don't need to memorize syntax. You don't need to prove yourself with cutting-edge frameworks. Your time is valuable—spend it on architecture and logic, not on remembering whether it's `let` or `const`.

Claude Code is your pair programmer who:
- Never gets tired
- Remembers every API
- Writes the boilerplate
- Explains when asked

**Your job:** Know what you want to build. Describe it clearly. Review the output. Guide the process.

That's it. Welcome back to coding.

---

*Built for the 60-year-old programmer renaissance. Your expertise + AI assistance = shipping projects again.*

**Skill GitHub URL:** https://github.com/thenatechambers/openclaw-skills-repo/tree/main/skills/veteran-dev-onboarding
