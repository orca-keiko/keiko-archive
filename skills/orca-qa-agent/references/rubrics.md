# QA Rubrics — ORCA

## How to Score
Score each criterion 1–5:
- 5 = Excellent, no changes needed
- 4 = Good, minor polish
- 3 = Acceptable, some improvement needed
- 2 = Weak — blocking issue, must revise
- 1 = Unacceptable — fundamental problem

Any criterion scoring ≤ 2 = **BLOCKING** — do not approve until resolved.

---

## Rubric: sales_outbound (v1)
*Cold/warm outreach emails, LinkedIn DMs, sequences*

| Criterion | Weight | What to look for |
|-----------|--------|-----------------|
| Personalization | High | Does it reference something specific about the prospect or their business? Generic = low score. |
| Value clarity | High | Is the ORCA value prop clear and relevant to *this* prospect's situation? |
| ICP fit | High | Does the prospect actually match the ICP? ($1M–$100M DTC, running ads, Shopify) |
| Tone | Medium | Direct, warm, not salesy. No buzzwords. Reads like a human wrote it. |
| Call to action | Medium | Single, clear ask. Not "let me know if you're interested." Specific time/action. |
| Length | Medium | Emails: <150 words. LinkedIn: <100 words. Respect their attention. |
| Accuracy | High | No invented facts about the prospect. No wrong company details. |

**Minimum passing total:** 28/35

---

## Rubric: cs_checkin (v1)
*Weekly Slack check-ins, customer emails, retention messaging*

| Criterion | Weight | What to look for |
|-----------|--------|-----------------|
| Data accuracy | High | Are the metrics correct and pulled from the right source? |
| Personalization | High | Named, uses their product/campaign names, not generic "your metrics" |
| Insight quality | High | Does it surface something actionable, not just numbers? |
| Tone | Medium | Warm, helpful, not robotic. Conversational for Slack. |
| Length | Medium | Slack: short and scannable. Email: structured with headers. |
| CTA | Low | Is there a clear invitation to respond or ask questions? |

**Minimum passing total:** 24/30

---

## Rubric: prd (v1)
*Product specs and bug intake documents*

| Criterion | Weight | What to look for |
|-----------|--------|-----------------|
| Problem clarity | High | Is the problem/bug precisely described? Can an engineer reproduce it? |
| Scope definition | High | Is v1 scope explicit? Are deferrals labeled? No "TBD" in core spec. |
| Acceptance criteria | High | Every AC must be testable. No vague language ("should work well"). |
| File paths / codebase refs | High | Exact file paths given, not just "the auth module" |
| Open questions | Medium | Unresolved items explicitly listed, not buried in spec |
| Devin readability | High | Can Devin read this and implement without asking questions? |

**Minimum passing total:** 28/35

---

## Rubric: onboarding_completion (v1)
*Onboarding summary reports sent to Nate or customer*

| Criterion | Weight | What to look for |
|-----------|--------|-----------------|
| Completeness | High | All checklist items accounted for (complete or flagged as missing) |
| Accuracy | High | No errors in customer name, metrics, or status |
| Next steps | High | Every missing item has an owner and recommended action |
| Tone | Medium | Professional but warm. Not alarm-bell for minor gaps. |
| Conciseness | Medium | Summary first, details below. Nate should get the picture in 30 seconds. |

**Minimum passing total:** 20/25

---

## Rubric: launch_comms (v1)
*Feature announcements, release notes, in-app notifications*

| Criterion | Weight | What to look for |
|-----------|--------|-----------------|
| Clarity | High | Is the feature explained in plain language? No technical jargon. |
| Value framing | High | Does it explain the *benefit*, not just the feature? |
| Accuracy | High | Does the feature actually work as described? |
| Audience fit | Medium | Right level of detail for the audience (customer vs. internal) |
| Tone | Medium | Excited but not hypey. ORCA voice: direct, operator-minded. |
| Call to action | Medium | Is there a next step? ("Try it now" / "Reply if questions") |

**Minimum passing total:** 24/30
