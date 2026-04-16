# Daily Brief Workflow

## Purpose

Generate a comprehensive morning brief for Nate, delivered via Slack or email.

## Trigger

- **Schedule:** 7:00 AM PT weekdays (cron)
- **Manual:** User requests "morning brief"

## Steps

### 1. Gather Context
- Read MEMORY.md for active projects
- Check calendar for today's meetings
- Fetch Granola action items from yesterday
- Check Linear for assigned issues
- Review GitHub PRs needing attention

### 2. Generate Brief

Structure:
```
🌅 Good Morning Brief — [Date]

📅 TODAY'S CALENDAR
[Meeting list with prep notes]

🎯 TOP PRIORITIES
[Active projects with status]

⏰ WAITING ON YOU
[Items needing Nate's input]

🚧 BLOCKED
[Items blocked on others]

📊 YESTERDAY'S WINS
[Completed items from Granola]

🤖 AGENT UPDATES
[Anything from Keiko to flag]
```

### 3. Deliver
- Post to #nate-keiko
- Or email to Nate

## Configuration

```json
{
  "name": "daily-brief",
  "cron": "0 7 * * 1-5",
  "tz": "America/Los_Angeles",
  "timeout": 120,
  "delivery": {
    "mode": "announce",
    "channel": "slack",
    "target": "#nate-keiko"
  }
}
```

## Customization

Edit `skills/orca-cos/SKILL.md` to adjust:
- Brief sections
- Data sources
- Delivery format
- Priority rules
