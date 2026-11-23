# Knowledgeware

Claude is already great at creating slides or charts or HTML pages, but I find that there are always adjustments and fine-tuning that I want to make for more polished results: use these style elements here, reorganize the generated HTML this way, make the chart look like this... Over many months of software development and knowledge work, these small improvements add up to days or weeks of time and loads of tokens. But. We are software engineers! We must improvise, adapt, overcome, and automate.

**Knowledgeware** is the name of a plugin that contains various practical and battle-tested tools for knowledge work (mostly in a professional and business context). In short, it makes multi-page HTML knowledge bases, diagrams and charts, and slide decks that can all share one, integrated visual style. Decks come out as PowerPoint files or as single-file HTML decks with a presenter view. Five built-in styles work with no setup, and you can add your own brand later so every deliverable matches it.

Skills included:
- **knowledge*BASE***: collect and systematize knowledge to aid you in daily work, a learning process, or developing ideas. The research behind a site lands as Markdown notes with sources and dates; the site itself is HTML with richer media, a visual language, and features like section and page navigation bars, callouts, tooltips, etc for human consumption;
- **brandware**: integrated brandbooks for adjusting any of your content to a specific style or company standard, with 5 "built-in" default styles that you can supplement with your own custom styles;
- **chartware**: a catalogue of charts for rendering your ideas or analysis in a rich visual language;
- **slideware**: presentation slides in PPTX and HTML format, with built-in tools for speaker notes, planning time per slide, progressive reveals and dynamic elements, etc.

## Install

Add the marketplace once, then install the plugin by name or pick it from the **Discover** tab of `/plugin`:

```
/plugin marketplace add andisab/swe-marketplace
/plugin install knowledgeware@swe-marketplace
```

In Claude Code v2.1.275 or later, one command does both:

```
/plugin install knowledgeware --marketplace andisab/swe-marketplace
```

In Claude Desktop: **Customize → Plugins → Add → Add marketplace**, enter `andisab/swe-marketplace`, then install **knowledgeware**. Shell commands, team settings, zip upload and claude.ai options are in the marketplace's [install guide](../../docs/install.md).

You need **Node.js** (22 or newer for HTML decks) for the deck engine, the style scripts and the draw.io server, **Python 3** for the PowerPoint and diagram checks, which use only the standard library, and **Chrome** (or Edge, Brave, Chromium) to edit HTML decks and to check and export them. Mermaid diagrams and SVG charts need neither. Ask in plain language; Claude prints the full path of every file it writes. If you don't say whether you want PowerPoint or HTML, slideware asks before it builds.

## Asking for things

Name the deliverable and the topic. Everything else is optional.

```
<deliverable> on <topic>, covering <A, B and C>, for <audience>, in the <brand> style, saved to <place>
```

| You say | You get | Built by |
|---|---|---|
| field guide, knowledge base, handbook, runbook site, study guide | A multi-page HTML site | knowledgebase |
| survey, landscape | A multi-page HTML site that compares the options: a matrix, a profile of each option and a how-to-choose page | knowledgebase |
| deck, presentation, slides | A PowerPoint file or an HTML deck. slideware asks which when you don't say | slideware |
| chart, diagram | Mermaid, inline SVG or draw.io | chartware |

**When you say nothing more**, a site covers the main aspects of the topic for practitioners in the field, uses your default brand or else a built-in style, and is saved as a new folder in the current directory. knowledgebase states what it settled on in a short block and then starts. It asks only when the request contradicts itself or is too ambiguous to plan.

**Your own defaults** go in your `CLAUDE.md` in Claude Code, or in your profile preferences on claude.ai: where sites are saved, which brand to use, where to publish. What you say in the request wins, then your instructions, then the defaults above. For example:

```markdown
## Deliverable defaults
- Save field guides and surveys under ~/Documents/Guides.
- Use the acmecorp brand unless I name another.
```

## **knowledgebase**: sites for the material a team reads repeatedly

![Two knowledge-base pages: an upgrade runbook and a dark incident review](../../docs/images/knowledgebase.jpg)

*Two pages from the knowledgebase template: a PostgreSQL upgrade runbook in the default palette and an incident review in a dark one.*

knowledgebase builds multi-page HTML sites for runbooks, field guides and incident reviews, and surveys that compare several products, platforms or approaches. A page is one HTML file with sidebar navigation, an on-page table of contents, callouts for traps and tips, Mermaid diagrams, tables, and a dated "last verified" stamp under any fact that goes stale. The dark page is the same template with its CSS variables set from another style, and nothing else changed. The plugin's librarian agent reads those stamps and re-verifies what's due.

**Try it.** *"Use the knowledgebase skill to build a field guide on PostgreSQL replication for our on-call team."* The skill researches the topic first and saves its notes in a `research/` folder: one file per subject with numbered sources, and a record of each claim it re-checked against the page it cites. In Claude Code the research runs as the plugin's `deep-research` workflow, with one researcher and one checker per subject. Then the skill writes a folder of linked HTML pages with navigation, diagrams and dated verification stamps. For a comparison, ask for a survey: *"Survey of managed vector databases for a platform team."* A knowledge base is a folder of HTML pages, with the research notes in `research/` and any draw.io diagrams in `diagrams/`.

**The skill didn't start.** It starts only when you name it ("use the knowledgebase skill to…") or ask outright to build a field guide, handbook, runbook site or HTML study guide. A passing mention of a knowledge base doesn't start a multi-page build.

### Keeping sites and decks current

Facts such as prices, quotas, versions and release status go out of date. A knowledgebase site keeps a maintenance page that lists each changing fact with its source and how often to re-check it, and a deck keeps its sources and a `Last verified` date. The **librarian** agent reads those records across a library, which is any folder of sites and decks. It has three modes:

- **`/knowledgeware:librarian status [library]`** reports what's due, what's overdue and what's coming up, plus open conflicts. It writes nothing.
- **`/knowledgeware:librarian plan [library]`** writes `librarian-plan.md` at the library root. The plan lists this week's sweeps, the sources shared across items (so each is checked once), what's coming up, the backlog, and what needs a person. Each plan picks up where the last one stopped.
- **`/knowledgeware:librarian sweep <site-dir>`** checks one site. It re-checks only the facts whose check interval has passed, sends research subagents to the primary sources, and writes what it found to `librarian-audit-<date>.md` in the site's folder: each verdict with its source, and each proposed edit as the exact old and new text. The site itself is untouched. Read the audit, mark any proposal you don't want as `skip`, then run **`sweep <site-dir> --apply <audit-file>`** to land the rest, with the `Last verified` stamps it earned and a changelog row. **`sweep <site-dir> --apply`** without a file does the research and the edits in one run, for a site you're happy to have maintained unattended. Either way it reports structural problems as suggestions and never restructures the site.

The library is the folder you pass, or else the folder in the `KNOWLEDGEWARE_LIBRARY` environment variable. The librarian never edits a deck, because re-checking a deck means editing it (an HTML deck in place, a PowerPoint deck through its build script), which slideware does. A deck built from research gets a **spec** instead: a one-page site beside it with the deck's facts, their sources and check intervals. The librarian sweeps the spec like any site and tells you which slides each stale fact feeds; a deck without a spec is reported from the `Last verified` dates on its sources slide, and you can ask for a spec to be built from the deck itself.

Sweeps are designed to run weekly from cron, launchd or any other scheduler. One sweep per site and one plan for the whole library looks like this:

```bash
claude -p "/knowledgeware:librarian sweep '/path/to/site'" --permission-mode acceptEdits --model opus
claude -p "/knowledgeware:librarian plan '/path/to/library'" --permission-mode acceptEdits --model opus
```

Each weekly sweep leaves an audit to review, and the plan lists the audits still waiting. Add `--dry-run` inside the quoted sweep command for a first run, so the sweep reports what it would change and writes nothing at all. Sites follow the contract in `skills/knowledgebase/references/maintenance.md`. For a site built before that contract existed, the librarian matches the sections by their content and reports where they differ. A site with no maintenance page at all can't be swept, and the librarian offers to generate one. `/knowledgeware:kb-maintain` still runs a sweep, so existing scheduled jobs keep working.

## **brandware**: the registry the other skills read

![The five built-in styles in light and dark with marks, swatches and a sample card](../../docs/images/styles.jpg)

*The five built-in styles in light and dark, each with its mark, palette swatches and a sample card from its own stylesheet.*

A style or brand is one folder: a brandbook in Markdown that states the palette, type and layout rules, a derived token file, the marks and logos, and a stylesheet. The five styles ship with the plugin, each with a light and a dark palette. A brand of your own goes in a directory you point the plugin at, so it survives plugin updates and shadows a built-in style of the same name, and a `.knowledgeware` file in a repository pins the brand for that project. Decks, sites and charts then share one identity without being told twice.

**Try it.** *"Use brandware to build a brand from https://example.com and set it as the default."* brandware reads the site's CSS and writes a brandbook, a Markdown file that describes a visual identity's colors, fonts and logos. From then on, every deck, site and diagram uses that brand unless you name another style.

### The five built-in styles

Name a style (`style-1` to `style-5`) in any request, or let the skill choose. When you name no style and haven't set a default brand, decks use `style-1`.

| Style | Look | Use for |
|---|---|---|
| **style-1**, Editorial Light | Warm cream background, serif headings, a coral accent | Research write-ups and pitches that should read as considered |
| **style-2**, Minimal | Pure white, one geometric sans-serif, a bright indigo accent, lots of whitespace | Product announcements and design-led decks |
| **style-3**, Dark Precision | Dark background, tightly spaced sans-serif, a bright violet accent | Engineering reviews and SaaS product material |
| **style-4**, Warm Sage | Warm gray background, serif headings, outlined containers, a sage green accent | Technical write-ups and internal training |
| **style-5**, Material Olive | Material Design 3 palette of olive, sage and teal on a pale cream-green background | Product roadmaps and sustainability decks |

Each style is a folder under `styles/` with the brandbook (`brand.md`), a generic mark for light and dark backgrounds (`assets/mark.svg`, `assets/mark-dark.svg`), a stylesheet with the tokens as CSS variables and the style's motif classes (`css/<name>.css`), and a README. Each also carries its other theme: a dark palette for the four light styles, and a light palette for style-3, which is dark to begin with. The marks are original drawings, free to use, and a brand of your own replaces them.

### Using your own brand

Ask Claude to *"use brandware to add a brand for example.com"*. brandware derives the style from the site, gathers its logos into the brand's folder, records where each one came from, and saves the brandbook in your brands directory. The derivation reads the site's HTML and CSS and picks colors and fonts by how often they appear, so compare the result with the live site before you rely on it. To make the brand your default, ask Claude to *"set example as the default brand"*, or run `echo example > $BRANDS/DEFAULT`.

`$BRANDS` here means your brands directory (see the next section), or `<plugin-root>/styles/brands` if you haven't set one. You can also add a brand by hand, from the plugin root:

```bash
mkdir -p $BRANDS/example/assets

# 1. Derive from a live website (a heuristic, so review the result by hand)
node scripts/derive-style.js https://example.com -o $BRANDS/example/brand.md

# 2. Import an existing .md or .css brandbook, or fetch one from Google Drive
cp ~/my-brandbook.md $BRANDS/example/brand.md
python3 scripts/fetch-resource.py <drive-share-url> $BRANDS/example/brand.md

# 3. Write one by hand, following skills/brandware/references/brandbook-spec.md and the acmecorp example
```

Logos and wordmarks go in the brand's `assets/` folder, and a stylesheet or starters can sit beside them in `css/` and `starters/`. A `css/slideware.css` refines slideware's slide patterns for the brand: colours, fonts and the details its guidelines call for. If you have a design kit or brand plugin already, copy its brandbook, logos and stylesheet into this shape and note where they came from in the folder's README. slideware installs a brand's Google Fonts when it builds a PowerPoint deck. To install them yourself, run `bash scripts/install-fonts.sh example`.

### Your knowledgeware home

Your own brands and slide patterns live in one folder outside the plugin, so plugin updates never touch them: `~/.claude/knowledgeware/` by default, or wherever `KNOWLEDGEWARE_HOME` points. Set it in `~/.claude/settings.json` rather than your shell profile, so every Claude Code session has it:

```jsonc
// ~/.claude/settings.json
{
  "env": {
    "KNOWLEDGEWARE_HOME": "~/my-knowledgeware"
  }
}
```

```
~/my-knowledgeware/
├── README.md              # what the folder holds
├── .gitignore             # leaves out caches and renders
├── brands/
│   ├── DEFAULT            # optional: one line naming your go-to brand, e.g. "acmecorp"
│   └── <name>/
│       ├── brand.md       # the brandbook
│       ├── tokens.json    # a cache derived from the brandbook (regenerated automatically)
│       ├── assets/        # logos, marks, wordmarks
│       ├── css/           # optional: <name>.css for pages, slideware.css for decks
│       └── README.md      # optional: provenance and notes
└── slideware/
    └── catalog/           # your own slide patterns, beside the ones the plugin ships
```

`node scripts/home.js` prints where each folder is, and `node scripts/home.js init` creates the home with its README and `.gitignore`. Its entries win over same-named entries in the plugin, and its `DEFAULT` file wins over the plugin's. It works well as a private git repository. To keep brands somewhere else, set `KNOWLEDGEWARE_BRANDS_DIR` to that folder; it takes the place of `brands/` in the home. Brands in the older flat layout (`<name>.md` next to `tokens/<name>.json` and `<name>/assets/`) keep working; move one into a folder whenever you edit it.

### How style resolution works

When a request names a style or brand, the skills look for it in three places, in this order:

```
<home>/brands/                 # your brands (checked first; or $KNOWLEDGEWARE_BRANDS_DIR)
styles/brands/                 # brandbooks inside the plugin install
styles/                        # the five built-in styles (checked last)
```

The first match wins. When a request names nothing, the skills look for a `.knowledgeware` file in the project or any parent directory (one line naming a brand, for a repository that's always in one brand), then the brand in the `DEFAULT` file, with your directory's file winning over the plugin's. With no `DEFAULT` file, each skill uses its own fallback: `style-1` for decks, the template's palette for knowledge bases, and the default styling for diagrams. Each skill maps the same brandbook onto its own medium (brandware's `references/consumer-contract.md` says what each one does with it and where its mapping lives), so a deck, a site and a diagram in one brand look like parts of one set. To list what's installed, run `node scripts/list-styles.js` (with `--brands`, `--names` or `--json`).

## **chartware**: charts and diagrams in three media

![Eight SVG charts in the Warm Sage style: grouped bars, line and area, donut, waterfall, heatmap, slopegraph, dumbbell and Sankey](../../docs/images/charts.jpg)

*Eight of chartware's chart templates with fuller data, inlined in a page that sets the Warm Sage style: grouped bars, line and area, donut, waterfall, heatmap, slopegraph, dumbbell and Sankey.*

![An architecture diagram in the Warm Sage style with nine nodes, two groups and icons from the sprite](../../docs/images/diagram.jpg)

*A flow diagram from the same template family: nine nodes in two groups, orthogonal edges through the gutters, icons from the sprite, and nothing the geometry lint objects to.*

chartware picks the medium by fit: Mermaid for diagrams that live in Markdown, hand-authored SVG for data charts and figures that must be exact, and draw.io through its bundled MCP server for diagrams someone will keep editing. The SVG templates carry their scale math in comments and read the page's theme tokens, so a chart inlined in a knowledgebase page turns dark with the page. A geometry lint checks a diagram's routing, labels and clipping before anything is rendered, and an existing draw.io, Mermaid or Excalidraw diagram can be redrawn in any medium with a ledger of what was kept, renamed or dropped.

**Try it.** *"Use chartware to make a draw.io diagram of the services in this repository."* chartware lays out the diagram and opens it in draw.io, where you can keep editing it. Ask for Mermaid when the diagram goes in a README, or for SVG when you want a data chart. A draw.io diagram opens in draw.io, and Mermaid and SVG go into the document you're working on or into their own file.

**What ships with it.** Thirteen SVG templates (bars, lines, donut, scatter, KPI tile, waterfall, heatmap, slopegraph, dumbbell, Gantt, Sankey, a flow diagram) and a sprite of 96 icons. The geometry lint (`skills/chartware/scripts/svg-lint.py`) catches diagonal or stacked edges, edges through nodes, clipped content and labels on lines, and a complexity budget keeps one diagram to 9 nodes and 12 edges. The digest script (`skills/chartware/scripts/diagram-digest.py`) extracts an existing diagram's nodes and edges and writes the fidelity ledger for a redraw. The official draw.io MCP server (`@drawio/mcp`) is bundled, and `npx` fetches it the first time it runs. Screenshot checks of SVG diagrams use the Playwright MCP or Claude in Chrome when one is installed (`claude plugin install playwright@claude-plugins-official`); without one, the diagram is delivered after a clean lint and Claude says the visual check was skipped.

## **slideware**: decks in PowerPoint or HTML

![Nine HTML slides in three built-in styles, a row each: an agent loop, a trust boundary and a staircase; a heatmap, blast-radius rings and a token breakdown; an agent system map, a layer stack and an equation with labelled terms](../../docs/images/decks.jpg)

*Nine HTML slides in three built-in styles, a row each. Material Olive: an agent loop with its hand-offs, a trust boundary, a staircase. Dark Precision: a chartware heatmap, blast-radius rings, a breakdown. Editorial Light: an agent system map, a layer stack, attention with labelled terms. The numbers are illustrative.*

slideware builds a deck from a short outline. A PowerPoint deck is written by a pptxgenjs build script. An HTML deck is one `index.html` file that holds the slides, the brand and everything needed to present them, so it runs offline and travels as one file. Styles come from the shared registry, so one outline renders in any of the five built-in styles or in your brand. HTML slides build from a catalogue of 39 patterns, each a proven way to express one kind of idea, written against the brand's tokens. Beyond titles, cards and tables, it covers what technical talks need: architectures and agent loops drawn in HTML that adapt to the number of boxes, code read line by line, terminal output with a verdict, equations with labelled terms, and results that put the claim first. `cli.js catalog` lists them, `cli.js gallery` builds a deck of every example in the brand of your choice, and charts come in as chartware templates placed as figures.

![A deck slide beside its presenter view with notes and pacing](../../docs/images/presenter.jpg)

*The big-number slide beside its presenter view: previous and next slides, the session timer with per-slide pacing, and the formatted speaker notes.*

Press `P` in an HTML deck and a second window opens with this view, kept in sync with the audience window. Notes are written with each slide, with `[pause]` markers and bold where you want them. The pacing plan comes from the deck's total minutes or from named sessions, and the header says whether you're ahead or behind. A slide marked hidden stays out of the deck and out of the plan.

**Try it.** *"Make a 6-slide PowerPoint deck on our Q3 platform roadmap in style-3."* slideware builds a `.pptx` file in your current folder, runs its layout checks, and fixes what they find before it hands the deck over. *"Turn this markdown document into an HTML deck I can present from a browser."* slideware writes a deck folder whose `index.html` holds the whole deck; open it in a browser and press `P` for the presenter view.

**PowerPoint or HTML?** Choose PowerPoint when people will edit the slides or need a `.pptx` file, which opens in PowerPoint, Keynote and Google Slides. Choose HTML when you'll present from a browser and want the presenter view with its pacing timer, or when you want to share a single file or a link.

**Where the files go.** Decks are saved in your current folder unless you name another location, and Claude prints each file's full path. An HTML deck is a folder holding `index.html`, plus a file per lane and a `lanes/` folder when it has lanes. Pictures live inside `index.html`, so nothing else has to travel with it. Nothing is installed per deck. Without a connection, only its Google Fonts fall back to system fonts.

**The presenter view.** Open the deck's `index.html` in a browser and press `P`. The deck's keys are capital letters, so hold Shift (or turn on Caps Lock); the lowercase letter does nothing. The presenter view opens in a second window, and moving either window moves both. If nothing happens, allow pop-ups for the page. `N` shows the notes at the bottom of the deck itself for rehearsal (drag the drawer's top edge to make it taller), and `?` lists every key.

**A running footer.** Ask for one ("put the program name in the footer") and every slide but the cover gets the text on the left and the page number on the right, with your brand's logo beside it when the deck uses a brand from the registry. Decks in the five built-in styles get the footer without a logo. Each deck's browser tab also shows a small slide icon in the deck's colours, so deck tabs stand apart from knowledge-base tabs.

**Moving around.** A small bar appears at the bottom of the deck when the mouse moves: previous and next, the slide number, the name of the current section, the overview and fullscreen. It fades after a moment and takes its colours from the deck's style.

**Lanes.** One deck can be worked for several audiences, such as two example customers, without a second copy of the slides. Ask for lanes and say what changes in each; slideware writes one file per lane next to the main deck, and the overview in any of them has a switcher that opens the same slide in another lane.

**The overview.** Press `O` in the deck or the presenter view to see every slide as a thumbnail, grouped under the deck's section slides, with the current slide outlined. Click a slide to go to it, or move with the arrow keys and press Enter; Esc closes. The overview takes its colors and fonts from the deck's style, so a dark deck has a dark overview. Opening the deck with `?overview` after its address starts in it. The `i` at the end of the navigation bar lists every key.

**Editing the deck yourself.** Ask Claude to open the deck for editing: it starts a small local server and gives you an address, which works in any browser with nothing to approve. Press `E`. Double-click any text to change it, format words or a whole block from the bar above it (bold, italic, size, your brand's fonts and colours, alignment), drag anything on a slide to move it, resize it from its corners, or pin it in place; a panel at the bottom holds the slide's speaker notes and a comment for Claude. The overview (`O`) hides, deletes and reorders slides. Press `S` to save into `index.html` itself; saves after each edit are automatic. You can also open `index.html` directly in Chrome, Edge or Brave and press `E`; the first save then asks for the deck folder, and the editor shows and copies its path for the picker. When Claude changes the deck while you have it open, the page reloads on the same slide and keeps your unsaved edits. With lanes, pick a lane in the editor's bar to edit just that lane; `B` rebuilds every lane file and checks the slides for overflow. A copy you send to someone else presents normally; `E` only works where the plugin is installed.

**Slide patterns.** HTML decks are built from a catalogue of slide patterns: proven layouts such as numbered steps, a timeline, before and after, or a row of numbers, each written to take on your brand's colours and fonts. They're starting points, not a fixed set: Claude adapts them, combines them and invents new layouts when the material needs one, and can save a good new one to your own catalogue in your [knowledgeware home](#your-knowledgeware-home). Ask for the pattern gallery to see them all in your brand.

**A PDF or PowerPoint copy of an HTML deck.** Ask Claude to export it. A PDF has one page per slide, fully built. A PowerPoint copy shows each slide as a picture with the text in editable text boxes on top, and keeps the speaker notes and hidden slides. Claude can also bring a PowerPoint deck in, either as an outline to redesign in your style or as a faithful copy with every shape in place.

**The fonts look wrong.** A PowerPoint file names its fonts but doesn't embed them, so it shows substitutes on any computer that lacks them. Before a build, slideware installs the style's missing Google Fonts and tells you which other fonts to install by hand. An HTML deck loads its fonts from Google Fonts, so without a connection it shows the fallback fonts the style names.

**Changing a deck after delivery.** Ask for the change, and Claude edits the deck in place, so your own edits stay. Ask Claude to "address my comments" and it acts on the comments you left in the editor and removes them. A deck made with an older version of slideware is converted the first time Claude changes it: Claude compares every slide against the old version and deletes the old files only after you approve.

**For maintainers.** The skill's own [README](./skills/slideware/README.md) has the six ways people prompt it, what it won't do, and the file map.

**Optional tooling.** None of these tools blocks a build. When one is missing, the skill still delivers and tells you which check it skipped.

| Tool | Used for | Without it | Install |
|---|---|---|---|
| **LibreOffice** | PowerPoint slide previews for the visual check | The deck still builds, without a preview review. | `brew install --cask libreoffice` · `sudo apt-get install -y libreoffice` |
| **poppler** (`pdftoppm`) | PowerPoint slide previews | Same as LibreOffice. | `brew install poppler` · `sudo apt-get install -y poppler-utils` |
| **Chrome** (or Edge, Brave, Chromium) | Editing HTML decks, and the overflow checks, pictures, PDF and PowerPoint export | The deck is still produced and presents in any browser, without a screenshot review or exports. | [google.com/chrome](https://www.google.com/chrome/) |
| **markitdown** | Reading an existing `.pptx`, to copy its style or to update it | Claude can't read the text of existing decks. | `pip install markitdown` |
| **Google Fonts access** | Installing a style's fonts for PowerPoint, and loading them in HTML | Text falls back to system fonts. | — |

## What's inside

| Component | What it does |
|---|---|
| **knowledgebase** skill | Builds multi-page HTML knowledge bases that work offline, such as field guides, handbooks, runbooks and study guides. A site whose facts change over time, such as prices or versions, gets a maintenance page so the librarian can keep it current. |
| `deep-research` workflow | The research step of a knowledgebase build in Claude Code: it plans the subjects, researches them in parallel, re-opens the source of each claim it will rely on, follows up on gaps and settles the page outline. Without the Workflow tool the skill does the same steps itself. |
| **brandware** skill | Manages the style registry the other three skills read: the built-in styles, your brands, and their logos and fonts. |
| **chartware** skill | Draws diagrams and data charts as Mermaid, hand-written SVG, or editable draw.io files, with a geometry lint, thirteen templates, an icon sprite, and import-and-redraw with a fidelity ledger. |
| **slideware** skill | Builds slide decks as PowerPoint files or as single-file HTML decks you edit in the browser. Both formats carry speaker notes, session pacing and hidden slides. |
| **librarian** agent and `/knowledgeware:librarian` | Reports which facts are due for re-checking across your sites and decks, writes an update plan, and fact-checks one site against its sources. See [Keeping sites and decks current](#keeping-sites-and-decks-current). |
| `/knowledgeware:kb-maintain` | A deprecated alias for `librarian sweep`, kept so existing scheduled jobs keep running. |
| **drawio** MCP server | The official draw.io server (`@drawio/mcp`, pinned to 1.10.0), which chartware uses to open diagrams in draw.io. `npx` fetches it from the npm registry the first time it runs. |

## What it runs, and what leaves your machine

Everything the plugin runs is a readable script inside the plugin folder: Node.js for the style registry and the deck engine, Python (standard library only) for the PowerPoint, diagram and site checks, and shell scripts that call them. On your machine, the deck engine also runs your installed Chrome headless to check and export HTML decks, and when you ask to edit a deck it serves it on 127.0.0.1 only (`serve`, stopped when you're done). The network is used in these cases and no others:

- **The draw.io MCP server.** `npx` downloads `@drawio/mcp@1.10.0` from the npm registry the first time chartware opens a diagram in draw.io, and the server opens the diagram in the draw.io web editor. It runs only in Claude Code and Cowork; claude.ai doesn't start local MCP servers.
- **Fonts.** `scripts/install-fonts.sh` downloads a style's fonts from Google Fonts when you ask for them, and HTML decks link Google Fonts stylesheets. Without access, text falls back to system fonts.
- **Mermaid.** A knowledgebase site vendors `mermaid.min.js` once at build time, so the finished site works offline: `vendor-mermaid.py` downloads the pinned release (11.17.2) from jsDelivr and writes it only if its SHA-256 matches the hash recorded in the script.
- **Files you point it at.** `scripts/fetch-resource.py` downloads the one URL you give it, such as a brandbook on Google Drive. For a Drive file behind the virus-scan page it keeps Google's confirmation cookie in a temporary file for that download and deletes it afterwards.
- **Research.** A knowledgebase build runs web searches and opens the pages it cites, and its checkers open those pages again.
- **The librarian.** A sweep fetches the sources a site cites and runs web searches to re-verify facts.

Nothing is sent anywhere else, no telemetry is collected, and no credential, token or key is read from your environment or files. Deck, site and diagram files are written where you ask, in your current folder by default. Two things live outside it: a copy of the HTML deck editor in Claude Code's plugin data folder (`~/.claude/plugins/data/`), which `new` and `refresh` keep current so `E` works in any deck, and your knowledgeware home (`~/.claude/knowledgeware`, or `KNOWLEDGEWARE_HOME`) when you keep brands or slide patterns there.

## Questions and troubleshooting

For updates, context cost, safety and "plugin not found" errors, see the [marketplace FAQ](../../README.md#faq).

**Claude said a visual check was skipped.** A preview or browser tool is missing, so Claude delivered the deck or diagram without reviewing screenshots of it. Install the matching tool from the slideware section's optional tooling table and ask Claude to check the file again.

**Claude says a skill needs the whole plugin.** You installed slideware or brandware on its own, for example from a skills directory. Both need the styles and scripts in this plugin, so install the plugin with the command in [Install](#install).

---

Part of [swe-marketplace](../../README.md). Changes are in the [changelog](../../CHANGELOG.md). MIT license.
