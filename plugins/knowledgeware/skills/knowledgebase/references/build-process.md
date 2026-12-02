# Knowledgebase Skill — Build Process

The build playbook for sites larger than ~4 pages: research, foundation, page writers and sweeps, plus the verification suite every build must pass. The parallel page writing was field-tested on a 20-page build (July 2026).

## Phase A — Research (the deep-research workflow)

Research produces the files in `research-contract.md`: one file per brief, the claims a checker re-opened, and a locked outline and glossary. It runs first, because the page list is settled from the evidence.

**With the Workflow tool.** This skill is the authorization to call it. Tell the user how many agents the run starts, then call the workflow by name. If the tool doesn't know the name, pass `scriptPath: "${CLAUDE_PLUGIN_ROOT}/workflows/deep-research.js"` instead:

```
Workflow({
  name: "knowledgeware:deep-research",
  args: {
    topic: "<topic>",
    type: "<field guide | survey>",
    typeFile: "<absolute path of the brief's type file in references/types/>",
    outDir: "<absolute path of the site folder>",
    asOf: "<today as YYYY-MM-DD>",
    aspects: ["<aspect>", "..."],
    audience: "<audience>",
    depth: "<quick | standard | deep>"
  }
})
```

| Depth | Briefs | Follow-up briefs after the gap review | Agents at most |
|---|---|---|---|
| `quick` | 3 | None | 8 |
| `standard` | 6 | 2 | 19 |
| `deep` | 10 | 4 | 31 |

- `aspects` and `audience` are optional. So are `briefs` (your own briefs, which skips planning), `maxBriefs`, `maxClaims` (claims checked per brief, 12 by default), `gapRound: false` and `models: {plan, research, verify}`. Set `models` when the user's instructions say which model subagents run on.
- The workflow returns the research files, the claim totals (verified, refuted, unverified, unchecked), the gaps and conflicts it found, and the outline. Give the user those totals, then read `research/outline.md`.
- If the session dies mid-run, relaunch with `resumeFromRunId`: finished agents return from cache.

**Without the Workflow tool**, do the same steps by hand, to the same contract:

1. Write the briefs from the type file: one per domain, or for a survey one per option with the same questions for each.
2. Run one background research agent per brief. Each writes `research/<slug>.md` and reports only a short summary; the depth goes in the file.
3. Run one checker agent per research file. It judges each claim by the page at its URL alone, writes `research/<slug>.claims.json` and appends the Verification section.
4. Review the files for gaps and conflicts, and research the important gaps once more.
5. Write `research/outline.md` and `research/glossary.md` from the evidence.

In a session with no subagents, take the steps in order yourself, with fewer and broader briefs.

Watch for: WebSearch budgets exhausting mid-run (agents should fall back to direct WebFetch of known URLs); agents going idle without reporting (the file on disk is the ground truth — check it before re-prompting); pages that render data client-side (mark unverified, note the console/CLI that would resolve it).

## Phase B — Foundation (main session, before any page writer)

1. **Page map + nav**: take the page list from `research/outline.md`, then fix the groups and reading order. The nav is defined ONCE and baked into the working template; every page carries identical nav markup.
2. **Working template**: copy `templates/page-template.html`, fill `{{SITE_TITLE}}`, `{{SITE_SUBTITLE}}`, `{{NAV_LINKS}}`, `{{FOOTER}}` — leave the per-page placeholders (`{{TITLE}} {{DESC}} {{CRUMB}} {{H1}} {{CHIPS}} {{CONTENT}} {{PAGENAV}}`) for writers. Park it at a stable path all agents can read.
3. **Vendor Mermaid** into the site folder: `python3 "${CLAUDE_PLUGIN_ROOT}/skills/knowledgebase/scripts/vendor-mermaid.py" .` downloads the pinned release (11.17.2) from jsDelivr, verifies its SHA-256, and writes `mermaid.min.js` beside the pages; it skips the download when a verified copy is already there.
4. **Prev/next chain**: write out the full ordered chain so each writer brief carries its exact PAGENAV values.

## Phase C — Writer fan-out (parallel background agents)

Writers start only after `research/outline.md` and `research/glossary.md` exist. Pages written in parallel without a shared outline come out disjoint.

Write the first content page in the main session, and give it to every writer as the page to mirror for structure, depth and tone. Then run one agent per 1–3 pages. Every writer brief must contain, verbatim:

1. **Template mechanics**: read the working template; replace all placeholders; set `class="pl active"` on the page's own nav link **in both the side nav and mobile bar**; zero `{{ }}` may remain (verify with `grep -c '{{'`).
2. **Format rules**: every `<table>` wrapped in `<div class="tscroll">`; Mermaid via `<pre class="mermaid">` (≤12 nodes, no raw `<` `>` in labels); volatile tables stamped `<p class="tag">Last verified: YYYY-MM-DD</p>`; scenario drills only on pages the page map marks instructional (none on reference pages; drawn from the research, never invented to fill the section), in a dedicated end section with links to the sections they exercise; HTML-escape text.
3. **Exact PAGENAV** prev/next values.
4. **Source files to read**: the page's entry in `research/outline.md`, `research/glossary.md`, the research files that entry names with their `.claims.json`, and the first page as the one to mirror. Writers don't add or rename pages.
5. **Claims rule**: use a verified claim with its source linked; leave a refuted claim out, or state what its source says; mark an unverified claim `(unverified)`.
6. **Tone directive**: engineering, concise, decision-first, big→medium→small.
7. **Self-verification + final report**: line count, placeholder grep result, section list.

### Chunked-write rule (learned the hard way)
A single giant Write of a 100KB+ page can die on a dropped connection with **nothing on disk**. For any page expected over ~60KB, instruct the writer to build incrementally: first Write = template shell with an `<!-- APPEND-POINT -->` marker before the pagenav; then 3–5 Edits each replacing the marker with (one or two sections + the marker again); final Edit removes the marker. Each operation stays under ~15KB so partial progress survives. Verify `grep -c 'APPEND-POINT' == 0` at the end.

### Recovering failed agents
Idle-with-no-report → check the output file on disk first; it's often complete. Failed mid-response → resume the same agent by name once (context intact); if it fails twice the same way, spawn a fresh agent with the chunked-write strategy instead.

## Phase D — Sweeps (main session or one cleanup agent)

- Consistency pass on pages written before conventions settled (stamps; drill sections on instructional pages, and none on reference pages, removing any that crept in; diagram conversion — triage `<pre><code>` blocks: only actual diagrams convert to Mermaid; code/arithmetic stays).
- One read across all pages for wording and facts: shared terms against `research/glossary.md`, and the same fact stated two ways on different pages against the `.claims.json` files.
- Pagenav chain repair after any page additions/splits.
- Index page map update (it lists every page — new pages need rows).

## Verification suite (must pass before "done")

Run from the site directory:

```bash
# count + placeholders + endings + self-active nav
ls *.html | wc -l
for f in *.html; do
  ph=$(grep -c '{{' $f); e=$(tail -1 $f | grep -c '</html>')
  act=$(grep -o 'class="pl active" href="[^"]*"' $f | head -1 | sed 's/.*href="//;s/"//')
  [ "$ph" != "0" ] || [ "$e" != "1" ] && echo "$f BAD ph=$ph end=$e"
  [ "$act" != "$f" ] && echo "$f ACTIVE-MISMATCH:$act"
done
# broken internal links (page.html, page.html#id, #id, local files) and raw < inside mermaid blocks:
# the shipped checker skips <script> blocks and counts only real id attributes, not TOC-assigned ones
python3 "${CLAUDE_PLUGIN_ROOT}/skills/knowledgebase/scripts/check-site.py"
# pagenav chain (eyeball: complete loop, no orphans)
for f in *.html; do echo "$f => $(grep -o 'class=\"pagenav\">.*' $f | grep -o 'href=\"[A-Za-z0-9._-]*\.html\"' | tr '\n' ' ')"; done
```

## Maintenance page (required for any site with volatile facts)

Build it to the full contract in `references/maintenance.md`: the eight canonical section ids, the master volatility table's exact column set (with complete page fan-outs and every source as a clickable `<a>` link), the cadence enum, the research-first update runbook, and a changelog seeded with the build row. That contract is what makes the site maintainable unattended by the plugin's `librarian` agent — verify the spec's §6 build-time checklist as part of this suite before declaring the site done.

## Rendering chartware posters without a draw.io MCP

Follow the canonical headless-render workflow in the chartware skill: `skills/chartware/references/drawio-layout.md` §Rendering without the draw.io MCP. Ship the resulting PNG + `.drawio.xml` source into this site's `diagrams/` folder.
