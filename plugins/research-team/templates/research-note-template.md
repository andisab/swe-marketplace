# A research note and its claims file

A sample of what one researcher saves for one subtopic, and what the claims file looks like after the checker has been through it. The names, prices and URLs are invented. The formats are defined in `agents/research-specialist.md` and `agents/research-checker.md`.

## The note: `01_serverless.md`

```markdown
# Serverless pricing for managed vector databases
Researched: 2026-11-22

## Findings

**How is serverless usage billed?**
Example A bills per million read units and per gigabyte stored, with no charge while an index is idle [1]. Example B bills per query and adds a minimum of $25 per month on its standard plan [2].

**What does the free tier include?**
Example A's free tier allows 5 indexes per project and 2 GB of storage [1]. Example B has no free tier and offers a 14-day trial instead [2].

**Where do the two disagree with third-party comparisons?**
An independent comparison lists Example B's minimum as $20 per month [3]; Example B's own pricing page, the primary source, says $25 [2].

## Sources
1. Pricing, https://example.com/pricing, primary. Example A's own pricing page.
2. Plans and billing, https://example.org/plans, primary. Example B's own pricing page.
3. Vector database price comparison 2026, https://example.net/compare, secondary. An independent blog's comparison table.

## Not confirmed
Whether Example A charges for cross-region replication. Its pricing page doesn't mention it; its sales team or a billing FAQ would settle it.
```

## The claims file as the researcher writes it: `01_serverless.claims.json`

```json
[
  {
    "id": "c1",
    "text": "Example A's free tier allows 5 indexes per project.",
    "url": "https://example.com/pricing",
    "quote": "Free: up to 5 indexes per project"
  },
  {
    "id": "c2",
    "text": "Example B's standard plan has a minimum of $25 per month.",
    "url": "https://example.org/plans",
    "quote": "Standard: $25 monthly minimum"
  },
  {
    "id": "c3",
    "text": "Example B offers a 14-day trial.",
    "url": "https://example.org/plans",
    "quote": "Start a 14-day trial"
  }
]
```

## The same file after the checker

```json
[
  {
    "id": "c1",
    "text": "Example A's free tier allows 5 indexes per project.",
    "url": "https://example.com/pricing",
    "quote": "Free: up to 5 indexes per project",
    "verdict": "verified",
    "note": "",
    "asOf": "2026-11-22"
  },
  {
    "id": "c2",
    "text": "Example B's standard plan has a minimum of $25 per month.",
    "url": "https://example.org/plans",
    "quote": "Standard: $25 monthly minimum",
    "verdict": "refuted",
    "note": "The page now says \"Standard: $30 monthly minimum\".",
    "asOf": "2026-11-22"
  },
  {
    "id": "c3",
    "text": "Example B offers a 14-day trial.",
    "url": "https://example.org/plans",
    "quote": "Start a 14-day trial",
    "verdict": "unverified",
    "note": "The page doesn't mention a trial.",
    "asOf": "2026-11-22"
  }
]
```

The writer then states c1 with its source, gives $30 for c2 (what the page says) or leaves the figure out, and either marks c3 "(unverified)" or drops it.
