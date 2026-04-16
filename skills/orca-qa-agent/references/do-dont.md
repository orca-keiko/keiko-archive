# QA Do/Don't Library — ORCA

## Approved Tone Examples

### Sales Outbound — Good
> "Hey [Name] — noticed [Company] is scaling paid social fast. Most DTC brands at that stage hit a wall because they can't connect ad spend to actual revenue. That's exactly what ORCA fixes. Worth 15 minutes?"

### CS Check-In — Good
> "👋 Happy Monday! Your ROAS on Meta was up 12% last week — looks like the new creative angles are landing. One thing to watch: your Google Ads pacing is running hot (115%). Let me know if you want to adjust targets."

### Sales Outbound — Bad (too long, too vague)
> "Hi there! I hope this message finds you well. I wanted to reach out because I believe our platform could potentially be a good fit for your organization. We help ecommerce brands with their analytics needs and I'd love to share more about what we do..."

---

## Banned Phrases

These phrases trigger automatic flag in any external-facing draft:

| Phrase | Why it's banned |
|--------|----------------|
| "I hope this message finds you well" | Generic opener — delete on sight |
| "reach out" (in cold email) | Overused, signals template |
| "synergy" / "leverage" / "optimize" | Buzzword — use specific language |
| "game-changer" / "revolutionary" | Hype — not ORCA's voice |
| "let me know if you're interested" | Weak CTA — replace with specific ask |
| "looking forward to hearing from you" | Filler — cut it |
| "I wanted to reach out because..." | Starts with "I" — no. Start with them. |
| "As per my last email" | Passive aggressive |
| "Please find attached" | Stuffy corporate speak |
| "Circle back" | Overused |
| "Touch base" | Overused |
| "Moving forward" | Filler |
| "At the end of the day" | Cliché |
| "Value add" | Jargon |
| em dashes as a style crutch (—) | In LinkedIn posts especially — use sparingly |

---

## Automatic Escalation Triggers

These situations always require escalation to Nate before proceeding:

1. **Pricing mentioned** — any dollar amount, pricing tier, or "custom plan" language
2. **Contract or renewal referenced** — any language about terms, length, or commitments
3. **Commitment to a feature** — "we're building X" or "that's on our roadmap"
4. **Customer complaint** — any signal of frustration, churn threat, or negative feedback
5. **Legal language** — anything that sounds like an agreement, warranty, or guarantee
6. **Competitor mentioned** — any reference to a competitor platform
7. **Data or privacy** — any question about how customer data is stored or used
8. **Unsubscribe or opt-out requested** — stop all outreach immediately
9. **Wrong company details detected** — wrong metrics, wrong name, wrong product
10. **Ambiguity about send list** — unclear who will receive the message

---

## Context Error Patterns to Catch

These are common errors to watch for in any draft:

- **Wrong company name** — double-check every instance of the company/person name
- **Metric mismatch** — if a number is cited, verify it matches the actual data source
- **Wrong product feature** — ORCA does not have [X] if [X] isn't in the codebase
- **Future tense used for launched features** — if it's live, don't say "soon"
- **Wrong contact name** — recheck the prospect/customer name before finalizing
