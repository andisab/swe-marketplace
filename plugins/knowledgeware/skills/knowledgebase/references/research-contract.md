# Research contract

What sits in a site's `research/` folder, who writes each file and who reads it. Pages are written from these files, never from memory. The deep-research workflow (`workflows/deep-research.js` at the plugin root) produces all of them; a build without the Workflow tool produces the same files by hand (`build-process.md` Phase A).

## Files

| File | Written by | Read by | Holds |
|---|---|---|---|
| `research/<slug>.md` | One researcher per brief | Page writers, the gap review, the librarian | The findings for one brief, with numbered sources |
| `research/<slug>.claims.json` | The checker for that brief | Page writers | The claims that were re-checked, with a verdict each |
| `research/outline.md` | One agent, after the research | Every page writer | The locked page list: file name, title, purpose, sections, the research files each page draws on |
| `research/glossary.md` | The same agent | Every page writer | Terms, product names and abbreviations, each with one spelling and one meaning |

## A research file

```markdown
# <brief title>
Last verified: YYYY-MM-DD

## Findings
Facts grouped under the question they answer. Each fact ends with its source number, like [3].
Numbers, names, versions and dates are kept exactly as the source states them.

## Sources
1. <title>, <URL>, primary. <one line on what the page is>
2. <title>, <URL>, secondary. <one line>

## Unverified
What was looked for and could not be confirmed, and what would settle it.

## Queries tried
The searches that were run.

## Verification
Added by the checker: each refuted claim with what its source says, and each claim that could not be checked.
```

Rules for the researcher:

- Open every page that is cited. A search result that was not opened is not a source.
- Prefer primary sources: official documentation, specifications, release notes, papers, and the maker's own pricing or status pages. Mark the rest secondary. Skip pages that cite nothing.
- When sources disagree, record both and say which is primary.
- A fact that could not be confirmed on an opened page goes under Unverified, never under Findings.

## A claims file

A JSON array. Each object is one fact a reader would act on and that could be wrong or go out of date: a number, price, limit, version, date, availability or status. One fact per claim, so the checker can give it one verdict.

```json
[
  {
    "id": "c1",
    "text": "The free tier allows 5 indexes per project.",
    "url": "https://example.com/pricing",
    "quote": "Free: up to 5 indexes",
    "kind": "number",
    "volatile": true,
    "verdict": "verified",
    "note": "",
    "asOf": "2026-11-22"
  }
]
```

`verdict` is one of:

| Verdict | Meaning | What a page writer does |
|---|---|---|
| `verified` | The cited page states the claim | Use it, with the source linked |
| `refuted` | The cited page states something different; `note` says what | Leave the claim out, or use what the source says |
| `unverified` | The page could not be opened, or doesn't address the claim | Use it only marked `(unverified)` |

A claim the checker could not check is `unverified`, never `refuted`. The checker judges each claim by the page at its URL alone, without the researcher's notes.

Volatile claims become rows in the maintenance page's master table (`maintenance.md`), with `url` as the source and `asOf` as the first `Last verified` date.

## The outline and the glossary

`outline.md` opens with one paragraph on who the site is for and how the pages fit together, then lists the pages in reading order. It is revised from the evidence after the research: a page the evidence calls for is added, and a page the evidence cannot support is dropped or merged. No page is written before the outline exists, and writers don't add or rename pages without updating it.

`glossary.md` fixes the wording that several pages share. A writer who needs a term that isn't in it adds the term there first.
