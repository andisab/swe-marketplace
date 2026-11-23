---
name: knowledgebase
description: Generate professional multi-page HTML knowledge bases and study guides for software engineering, data science, and AI/ML work — field guides, solution handbooks, service catalogs, team runbooks, onboarding documentation, technical study resources, and surveys that compare products, platforms or approaches. Produces self-contained, offline-capable HTML sites with sidebar navigation, light/dark theming, Mermaid diagrams, and verification stamps. Activate ONLY when the user explicitly invokes this skill by name ("/knowledgebase", "use the knowledgebase skill to...") or by its former names "study-guide" / "knowledgeware", or unambiguously asks to BUILD one of this skill's deliverables — a field guide, handbook, runbook site, survey or landscape site, or multi-page HTML study guide / reference site. Do NOT activate merely because the word "knowledgebase" or "knowledge base" appears in conversation — e.g., querying or updating an existing knowledge base is NOT a trigger.
---

# Knowledgebase: Technical Knowledge-Base Generator

Generate a **professional-grade, multi-page HTML knowledge base** — the kind a senior architect keeps open in a browser tab and trusts in front of a customer. Not ordinary notes: a working reference with decision frameworks, verified numbers, honest uncertainty, and a maintenance story.

## Operating persona and tone

Write as a **seasoned senior solutions architect / staff engineer** producing a reference for peers:

- **Engineering methodology over business prose.** Runbooks, decision trees, tables, and structured lists BEAT long-form copy. Context-setting is fine but brief.
- **Clear, substantive, factual.** No filler, no cheerleading, no "in today's fast-paced world."
- **Decision-first ordering.** Every page runs **big decisions → medium decisions → fine detail**. The top of a page is what a practitioner needs in the room; nuance lives below.
- **Runbook-first openings.** Where a page describes a process, open with a prioritized step sequence (numbered, imperative), then elaborate per step. Start with constraints (regulatory/compliance envelope first) when the domain involves platform or architecture selection.
- Every concept answers: *what it is / why it exists / when to use / when NOT to use / trade-offs / common mistakes / production behavior*.
- **Honest uncertainty wins.** Anything not confirmed against a primary source is marked `(unverified)`. An honest gap plus a verification plan beats a confident wrong number. Never invent figures.
- **Citations are clickable.** Whenever a source has a URL, cite it as a live link (`<a href="…" target="_blank" rel="noopener">`) — in refs callouts, footnotes, inline source mentions, and the maintenance page's volatility/fact-checking tables alike. A bare domain name or plain-text title the reader must google is a broken citation.

## The brief: settle it, state it, start

A request needs only a deliverable word and a topic. Resolve everything else into a brief:

| Field | From the request, otherwise |
|---|---|
| Type | "survey", "landscape" or "compare …" selects `references/types/survey.md`. Anything else selects `references/types/field-guide.md` |
| Aspects | "covering A, B and C". Otherwise open: the main aspects for the audience |
| Audience | "for <audience>". Otherwise practitioners in the field |
| Brand | A named brand or style. Otherwise the brandware resolution contract (below) |
| Location | "save to <place>". Otherwise a new folder named for the site, in the current directory |
| Depth | "quick" or "deep". Otherwise standard |

- **Precedence:** what the request says, then the user's own instructions (their CLAUDE.md or profile may name a library folder, a brand or a place to publish), then the defaults above.
- **State the brief** in one short block before starting: type, aspects, audience, brand, location and depth. Then start. Don't ask the user to confirm defaults.
- **Ask only** when the request contradicts itself or one of the user's instructions, or when the topic is too ambiguous to plan.
- **Publishing** anywhere other than the folder is the user's instruction to give. Build the folder first, then follow it.

## Process pipeline

Follow the phases in order. For a small resource (1–4 pages) run them solo; for larger sites, fan out subagents per the parallel-build playbook in `references/build-process.md`.

### 1. Scope and page map
Read the brief's type file in `references/types/` first: it lists the pages this kind of site needs and the questions each page must answer. Then agree (or infer) the site's purpose, audience, and page list before writing anything. Organize navigation by **the reader's workflow** (phases of a process, decision order), not by source material. Define the full nav ONCE — every page carries identical nav markup. Plan a `quick-reference` page (numbers, traps, checklists) and a `maintenance` page (see §5) for any site with volatile facts. Mark each page in the map **instructional** (its job is to teach the reader to apply something: a study guide, training material, onboarding, a tutorial) or **reference** (the reader looks things up or follows it: a runbook, field guide, catalog, handbook, quick-reference, maintenance or spec page). The mark decides whether the page gets scenario drills (§Content quality bar); a site is often mostly reference with a few instructional pages, or the reverse.

### 2. Research first, write second
- Prioritize **official documentation** above everything; then reputable engineering sources. When sources disagree, say so and treat official docs as truth.
- Research findings land in the site's `research/` folder, to the contract in `references/research-contract.md`: one file per brief with numbered sources and an unverified section, the claims that were re-checked against their sources, and a locked outline and glossary. Pages are built FROM these files, never from memory alone.
- For a site of more than about four pages, run the **deep-research workflow** (`references/build-process.md` Phase A). It plans the briefs from the type file, researches them in parallel, re-opens the source of every checked claim, follows up on gaps and locks the outline. Without the Workflow tool, do the same phase by hand; the files are the same.

### 3. Build pages from the template
Use `templates/page-template.html` (this skill's directory). It provides: Anthropic-palette CSS with dark mode, adaptive width (`clamp(900px, 86vw, 1400px)`), sticky sidebar nav + mobile nav, scrollspy on-page TOC, horizontally scrollable table wrappers, and Mermaid wiring. Full mechanics, placeholder semantics, HTML idiom catalog (callouts, cards, scenario drills, stamps), and diagram rules: **read `references/formatting.md` before writing the first page.**

### 4. Verify before declaring done
Run the verification suite in `references/build-process.md` §Verification: zero leftover placeholders, every page's nav highlights itself, zero broken internal links, files end with `</html>`, no raw `<` inside Mermaid blocks, prev/next chain is a complete loop. A page is not done until it passes.

### 5. Design for decay
Volatile facts (prices, quotas, GA statuses, availability) rot. Every volatile table carries a `Last verified` stamp; any site with volatile facts gets a **maintenance page** built to the contract in `references/maintenance.md`: canonical section ids, a master volatility table whose rows are executable work orders (data class / complete page fan-out / authoritative source **as a clickable link** / change frequency / cadence enum / check method), the research-first update runbook, and a changelog that records no-change sweeps too. Treat >90-day-old stamps as stale. The contract is what lets the plugin's `librarian` agent (`/knowledgeware:librarian sweep` on a weekly schedule) maintain the site unattended — run the spec's §6 build-time checklist before declaring the site done.

### 6. Specs for decks
A deck is kept current through a **spec page**: a one-page site built to the maintenance spec's §7 (`references/maintenance.md`), with the deck's volatile facts as the `master` table and the usual maintenance sections. Build one when slideware asks for it beside a deck built from research, or when a user wants an existing deck maintainable: seed the master table from the deck's `Sources:` / `Last verified:` lines, mark guessed cadences for review, and follow the deck's style. Then slideware wires the deck to it: `"spec"` in an html deck's settings and `data-teaches` on its slides. A deck's plan (`deck-plan.md`, or `<unit>.md` beside the spec page) is not part of the spec; leave it where it is.

## Brand override (brandware)

A brand or style named for the site ("in the AcmeCorp brand", "AAB style") resolves through the registry per the **brandware skill's resolution contract** (`../brandware/SKILL.md` §Resolution contract: the user's brands directory, then the plugin's brands, then the five generic styles; when nothing is named, the `.knowledgeware` and `DEFAULT` markers, telling the user what they resolved to). Map its palette and typography onto the template's `:root` CSS variables and the Mermaid `themeVariables` init per this skill's `references/brand-mapping.md` (the intent it implements: brandware's `references/consumer-contract.md`) — the template is fully variable-driven, so retheming touches only those two blocks. Chartware posters in a branded site follow the same brandbook (§chartware mapping — understated: neutral ink carries structure, accents annotate), and any data charts follow brandware's `references/chart-styling.md`. This skill's own fallback, when no brand is named or installed and no marker resolves: the template's default palette, and say so — brands are never a hard dependency.

## Diagram policy (hybrid)

- **Default: Mermaid**, rendered by a locally vendored `mermaid.min.js` (copy it into the site folder; the template wires a theme-aware init matched to the palette). Diagrams stay text-editable forever — right for a living document.
- **Posters: chartware (draw.io)** for the 2–4 highest-value diagrams where visual communication is the point (the site's master flow, key decision gates). Export PNG into `diagrams/`, keep the `.drawio` XML source beside it, embed with a caption noting the source file. Use the `chartware` skill for authoring.
- Mermaid rules: `<pre class="mermaid">` blocks; ≤12 nodes per diagram; **never raw `<` or `>` inside labels** (write "under 200K" or use `&lt;`); `flowchart TD` for decisions, `LR` for pipelines.
- Genuine code samples, worked arithmetic, and config blocks stay as `<pre><code>` — only *diagrams* get converted.

## Content quality bar (per page)

- Dense `<section>` blocks with h2/h3; many comparison tables (each wrapped in `<div class="tscroll">`); one or two Mermaid diagrams; callouts (`tip` = field tip, `warn` = trap, `arch` = architect's lens, `refs` = sources).
- **Scenario drills, on instructional pages only**: 1–2 practitioner situations in a dedicated end section, each linked to the section/workflow it exercises, with a `<details>` expandable model answer. Reference pages get none: a reader looking something up doesn't need an exercise, and a drill added to fill the page reads as filler. Even on an instructional page, a drill must come from the material itself (a situation in the research, a failure mode the page documents, a decision the reader will actually face); if you'd have to invent a company, a story or a number to make one fit, leave it out. Zero drills beats a contrived one. The rule covers the idea, not the heading: an "Examples", "Case study", "Try it" or "Worked scenario" section that poses a situation for the reader is a drill, and follows the same rule.
- **Worked examples** belong where they make a mechanism concrete, on either kind of page, and use real figures from the research (a quota, a price, a measured latency), never an invented scenario dressed up as one.
- Cross-link pages like chapters of a book; link official docs inline on load-bearing facts.
- 30–80KB per page is the typical depth band. Condense aggressively from research rather than padding.
- Decision tables carry a "choose on" rule — if a recommendation doesn't trace to a stated constraint or measured number, it's a preference; label it as one.

## Anti-patterns (reject these in your own output)

Solution-first prose with no decision framework · long paragraphs where a table would do · unstamped volatile numbers · invented or "typical" figures · diagrams as ASCII art · pages organized by source material instead of reader workflow · marketing tone ("powerful", "seamless") · claiming completeness ("exhaustive") instead of scoping honestly ("80/20, deliberately not exhaustive").
