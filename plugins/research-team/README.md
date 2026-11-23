# research-team

research-team turns one research question into a short, cited report whose key facts have been checked against their sources. It splits the topic into two to five subtopics and has a separate agent research each one in parallel, opening every page it cites. A second set of agents re-reads the pages behind the facts that matter, and a writer agent combines the notes into a report of 500 to 800 words. The report is plain Markdown by default, formatted for Obsidian or Joplin when you say so, or a single HTML file. Use it for questions that need several sources, such as comparing tools, surveying a market or catching up on a field.

## Install

In Claude Code (v2.1.275 or later), one step:

```
/plugin install research-team --marketplace andisab/swe-marketplace
```

Or add the marketplace once, then install by name:

```
/plugin marketplace add andisab/swe-marketplace
/plugin install research-team@swe-marketplace
```

In Claude Desktop: **Customize → Plugins → Add → Add marketplace**, enter `andisab/swe-marketplace`, then install **research-team**. Shell commands, team settings, zip upload and claude.ai options are in the marketplace's [install guide](../../docs/install.md).

## Try it

The coordinator starts only when you name the plugin in your request. Paste one of these into Claude Code:

- *"Use research-team to research vector database pricing."*
  The coordinator names the subtopics it picked and starts one researcher for each. When the writer finishes, the coordinator prints the report's path, such as `~/Documents/Claude/Research/reports/vector-database-pricing_summary_20261122.md`, and how many claims were verified.
- *"research-team: compare Django, Flask and FastAPI for a new internal API, as a decision brief."*
  Each framework becomes a subtopic, usually with one more for selection criteria. The report follows the decision brief's sections, with a citation for every claim.
- *"Use research-team to research the EU AI Act's obligations for model providers, for my Obsidian vault, and save it in ~/Obsidian/Research."*
  Because the request mentions Obsidian, the report starts with a properties block (title, date, tags, sources) and uses Obsidian callouts, and because it names a folder, the notes and the report go under `~/Obsidian/Research/` instead of the default. Say "for Joplin" instead to get `>[toc]` at the top for Joplin's table of contents.
- *"Use research-team to research what changed in PostgreSQL 18, as an HTML report."*
  The report is one self-contained `.html` file that opens in any browser, follows your system's light or dark setting, and loads nothing from the network.

The request has one shape: `Use research-team to research <topic>`, then optionally a report type, a format and a folder. Whatever you leave out gets a default. [`templates/research-request-template.md`](./templates/research-request-template.md) lists the words that change the result.

## How it works

1. **Split.** The coordinator says in one line what it will do: the subtopics, the format and the folder. It creates a notes folder for this run, named after the topic and the date, such as `research_notes/vector-database-pricing_20261122/`.
2. **Research.** It starts one `research-specialist` agent per subtopic, all at the same time. Each researcher runs 3 to 7 web searches and opens the pages it means to cite, because a search snippet can be out of date. It saves a note with numbered sources, and beside it a claims file: up to six facts a reader would act on, such as prices, limits, versions and dates, each with the page and the sentence that states it. Facts it couldn't confirm on an opened page are listed separately.
3. **Confirm.** Each agent ends its reply with a short `output-manifest` block that names the file it wrote. The coordinator confirms that every named file exists on disk, and it restarts a researcher once if its note is missing.
4. **Check.** It starts one `research-checker` agent per claims file. A checker sees only the claims, never the researcher's note. It opens each cited page and marks the claim `verified` (the page says so), `refuted` (the page says something different) or `unverified` (the page wouldn't open or doesn't cover it).
5. **Write.** One `research-report-writer` agent reads the notes and the checked claims, loads the `report-formats` skill, and writes the report as the type that fits: a technical survey or rundown, a decision brief, a landscape scan, a what's-new digest or a source summary. A refuted claim is corrected to what its source says or left out. An unverified claim is marked "(unverified)" or left out. A line above the sources gives the counts.
6. **Hand over.** The coordinator confirms that the report exists, then gives you its path and the counts.

Researchers run in parallel, and so do checkers, so a run takes about as long as the slowest researcher, the slowest checker and the writer together. A run starts up to eleven subagents on Sonnet (five researchers, five checkers and the writer), and they count toward your usage like any other subagent work. If your own instructions name a model for subagents, the coordinator uses it.

The coordinator is a skill rather than an agent because of how Claude Code runs agents. Every agent runs as a subagent, and a subagent can't start subagents of its own. A skill runs in your main conversation, so the coordinator can start the other agents itself.

## What's inside

| Component | Kind | What it does | Tools |
|---|---|---|---|
| `coordinator` | Skill | Splits the topic, starts and confirms the agents, and hands over the report. | `Agent` (`Task` in older versions), `Bash` limited to `mkdir`, `Glob`, `Read` |
| `research-specialist` | Agent, Sonnet | Researches one subtopic, opens the pages it cites, and saves a note and a claims file. | `WebSearch`, `WebFetch`, `Write` |
| `research-checker` | Agent, Sonnet | Opens the page behind each claim and writes a verdict. | `Read`, `WebFetch`, `Write` |
| `research-report-writer` | Agent, Sonnet | Reads this run's notes and claims and writes the report. | `Glob`, `Read`, `Write`, `Skill` |
| `report-formats` | Skill | The format profiles (Markdown, Obsidian, Joplin, HTML), the HTML template, the six report types with their section lists, and the rules for checked claims. | — |

[`patterns/research-pipeline.md`](./patterns/research-pipeline.md) explains the design, and `templates/` holds sample requests and a sample note with its claims file, for anyone changing the plugin. `tests/contract-test.js` checks that the skill, the agents and the template still agree with each other.

## Requirements

The researchers, the checkers and the writer are agents, so research-team needs a surface that can start a plugin's agents: Claude Code, or Cowork in Claude Desktop. The agents use the `WebSearch` and `WebFetch` tools, so a run also needs a session where both are available.

Where a session's files aren't on your computer, such as a cloud session, the coordinator also hands the report over in the conversation, as a file or as text, because a path into a workspace you can't open is no use.

## Questions and troubleshooting

**Where do the notes and the report go?** Each run's notes go to a folder of their own under `~/Documents/Claude/Research/research_notes/`, such as `research_notes/vector-database-pricing_20261122/`, and reports go to `~/Documents/Claude/Research/reports/`. The coordinator creates the folders as it needs them. To use another base folder, name it in the request ("save it in ~/Obsidian/Research"), and the same `research_notes/` and `reports/` layout is created there.

**Can it save the report into my notes app or document library?** The plugin itself only writes files. If your own instructions (your `CLAUDE.md`, or your profile preferences in the Claude apps) name a destination that Claude reaches through a tool, such as a notes app or a library connector, the coordinator saves the finished report there too, after confirming it on disk, and asks once if your instructions leave a choice open.

**Why didn't "research X" start a research run?** The coordinator starts only when you name the plugin, as in "use research-team to …" or "research-team: …". That way a question that one web search can answer doesn't start eleven agents.

**How far can I trust a checked claim?** `verified` means a second agent opened the cited page and found the claim stated there. It doesn't mean the page is right, and the checker doesn't look for a better source. Only the facts each researcher listed are checked, up to six per subtopic; the rest of the report still cites its sources but wasn't re-read. The line above the sources says how many claims were verified, unverified, corrected or dropped, and not checked.

**What does "(unverified)" in a report mean?** The cited page couldn't be opened when the checker tried, or it didn't state the whole claim. The claim may still be true. Open the source before relying on it.

**Can notes from an earlier run end up in a new report?** No. The writer reads only the current run's folder. A second run on the same topic on the same day gets a new folder whose name ends in `-2`, and its report name ends in `-2` too, so it doesn't replace the first report. Nothing deletes old notes, so clear out `research_notes/` when you no longer need them. Versions before 1.2.4 kept every run's notes in one folder and could mix topics.

**What happens when an agent fails?** The coordinator restarts each researcher whose note is missing, once. If a note is still missing after that, the coordinator doesn't start the writer. It tells you which subtopics failed and whether the researcher returned no manifest or named a file that isn't on disk. A checker that fails isn't restarted: its claims go into the report as not checked, and the counts say so.

**Can it write for Obsidian, Joplin, VS Code or Cursor?** Plain Markdown, the default, renders the same in VS Code, Cursor and GitHub. Say "for my Obsidian vault" to get a properties block and callouts, and name the vault folder to have the report saved there. Say "for Joplin" to get `>[toc]` at the top; the plugin saves a Markdown file and doesn't create the note itself, so bring it in with **File → Import → MD**. Versions before 1.3.0 shipped a Joplin-only formatting skill with one person's stylesheet rules; it's gone, and a Joplin skill of your own in `~/.claude/skills/` takes precedence over the Joplin profile.

**What is in the HTML report?** One file with its styles inline: no scripts, no fonts or images from another site, light and dark colours from your system setting, and print styles. Citations are numbered links to the sources list at the end. The template is `skills/report-formats/assets/report.html`.

**Can I get a longer report, or a particular kind?** The writer aims for 500 to 800 words unless its instructions ask for more, and picks the report type from the findings. Say what you want in the request, such as "a detailed technical rundown" or "a decision brief", and the coordinator passes it on.

**I want a whole site, not a short report.** That is a different job. The [knowledgeware](../knowledgeware/) plugin builds multi-page field guides and survey sites with deeper research. research-team doesn't depend on it.

For installing, updates, context cost and safety, see the [marketplace FAQ](../../README.md#faq). To request a feature or report a problem, open an [issue](https://github.com/andisab/swe-marketplace/issues).

---

Part of [swe-marketplace](../../README.md). Changes are in the [changelog](../../CHANGELOG.md). MIT license.
