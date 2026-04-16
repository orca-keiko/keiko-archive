# CS Playbooks — ORCA Customer Success Agent

## Weekly Check-In Templates

### Standard Check-In (Slack — #orca-[clientname])
```
👋 Hey [name] — happy Monday! Here's your weekly ORCA snapshot:

📊 **Last 7 days:**
- Meta ROAS: [value] ([+/-%] vs. prior week)
- Google ROAS: [value]
- Total revenue: $[value]
- Top campaign: [name] — $[revenue] @ [ROAS]x ROAS

💡 **One thing to watch:**
[Specific insight: e.g., "Your Prospecting campaigns are pacing 20% ahead of budget — may want to adjust if you're trying to hit monthly targets."]

Any questions? Reply here or ping me directly.
```

### Low-Engagement Check-In (for customers who don't reply to standard check-ins)
```
Hey [name] — quick check-in. [Company]'s data is synced and looking healthy. 
[1 key metric]. Let me know if there's anything you want to dig into this week!
```

---

## Reactivation Playbooks

### Tier 1: 7-Day Inactive
**Trigger:** PostHog — last seen 7+ days ago
**Action:** Send check-in with extra insight hook

```
Hey [name] — noticed it's been a bit since you've logged in. 
Wanted to flag: your [top performing metric] actually improved [X]% last week. 
Might be worth a look! https://app.goorca.ai
```

### Tier 2: 14-Day Inactive
**Trigger:** PostHog — last seen 14+ days ago
**Action:** Surface to Nate + draft personalized reactivation

```
Hey [name] — checking in! It's been a couple weeks since we've seen you in ORCA.
Quick question: is there something specific that hasn't been working for you, 
or just been heads-down busy?

We recently [shipped X feature / improved Y] — would love to get your take 
when you have a few minutes.
```

Always escalate 14-day inactives to Nate with this summary:
```
⚠️ Reactivation needed: [Company]
Last login: [date]
Last feature used: [feature]
Recommended action: [send template / schedule call]
Draft ready for your review.
```

### Tier 3: 30-Day Inactive
**Trigger:** PostHog — last seen 30+ days ago
**Action:** Flag as churn risk to Nate, draft 3-touch reactivation sequence

```
Touch 1 (Day 0): Personal Slack from Nate or Keiko
Touch 2 (Day 3): "What would make ORCA more useful for you?"
Touch 3 (Day 7): "Happy to do a quick walkthrough / hear your feedback"
```

---

## Churn Risk Signal Matrix

| Signal | Urgency | Action |
|--------|---------|--------|
| 30+ days inactive | HIGH | 3-touch reactivation + Nate alert |
| 14+ days inactive | MEDIUM | Reactivation draft + Nate alert |
| Support tickets increasing (3+ in a week) | HIGH | Nate alert + check-in |
| Negative Slack sentiment | HIGH | Nate alert immediately |
| Billing dispute or charge failure | CRITICAL | Nate immediate |
| Contract renewal in <30 days + inactive | HIGH | Nate alert |
| No login from invited teammate (7+ days) | LOW | Follow up in check-in |

---

## Feedback Collection

When a customer sends a question or feedback in Slack, log it:
```
Company: [name]
Date: [YYYY-MM-DD]
Type: [question / feature request / bug / positive feedback / complaint]
Content: [verbatim quote]
Status: [logged / escalated / resolved]
```

**FAQ candidate threshold:** Same question from 2+ different customers → flag to Nate/Product.

**Feedback categories to track:**
- Reporting gaps (metrics they want but don't have)
- Feature requests (workflows they can't do)
- Bugs (things that broke)
- Positive signals (wins to amplify in marketing)
