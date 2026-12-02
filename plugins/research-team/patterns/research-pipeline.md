# The research pipeline

How a research-team run is put together and why. This is for anyone changing the plugin; the README covers using it. The instructions the agents follow live in `skills/coordinator/SKILL.md` and the three files under `agents/`, and `tests/contract-test.js` checks that those files agree with each other.

## Shape

```
request
  │
  ▼
coordinator (skill, main conversation)
  │  splits the topic into 2-5 subtopics
  ├──▶ researcher 1 ──▶ 01_<slug>.md + 01_<slug>.claims.json
  ├──▶ researcher 2 ──▶ 02_<slug>.md + 02_<slug>.claims.json
  └──▶ researcher N ──▶ …
  │  confirms the notes on disk, restarts a failed researcher once
  ├──▶ checker 1 ──▶ verdicts written into 01_<slug>.claims.json
  ├──▶ checker 2 ──▶ verdicts written into 02_<slug>.claims.json
  └──▶ checker N ──▶ …
  │
  └──▶ writer ──▶ reports/<topic>_summary_<date>.md or .html
  │  confirms the report on disk
  ▼
path, verdict counts and, off the user's machine, the report itself
```

A run starts at most 11 agents: 5 researchers, 5 checkers and the writer.

## Decisions

**The coordinator is a skill.** A subagent can't start subagents, so the orchestration has to run in the main conversation.

**Agents hand off through files.** Each agent has its own context and sees only its prompt. Notes on disk survive a lost reply, can be inspected afterwards, and keep the coordinator's context small: it reads manifests, not findings.

**Researchers open what they cite.** A search snippet can be stale or cut off, so a search result that wasn't opened is not a source. Facts that no opened page states go under "Not confirmed".

**A different agent re-reads the sources.** The researcher lists up to six claims per note: the numbers, prices, limits, versions and dates a reader would act on. The checker gets the claims file and nothing else, opens each cited page and gives a verdict. It never sees the note, so a verdict rests on the page and not on the researcher's account of it.

**Three verdicts, and unchecked is its own state.** `verified`: the page states the claim. `refuted`: the page states something different. `unverified`: the page couldn't be opened or doesn't address the claim. A claim that was never checked has no verdict, and is never treated as refuted.

**The writer has no web tools.** It can only arrange what the notes hold, so every sentence in the report traces to a note and through it to an opened page.

**Each run has its own notes folder.** The writer reads one folder, so notes from an earlier run on another topic can't leak into a report.

**Every claimed file is confirmed on disk.** Each agent ends its reply with an `output-manifest` block naming the file it wrote, and the coordinator checks the path with Glob before going on. A researcher whose note is missing is restarted once. A checker that fails isn't restarted; its claims go into the report as not checked, and the hand-over says so.

## Files in a run

`<base>` is `~/Documents/Claude/Research` unless the request names a folder.

```
<base>/
├── research_notes/
│   └── vector-database-pricing_20261122/     one folder per run
│       ├── 01_serverless.md                  note, written by a researcher
│       ├── 01_serverless.claims.json         claims, written by the researcher, verdicts added by a checker
│       ├── 02_provisioned.md
│       └── 02_provisioned.claims.json
└── reports/
    └── vector-database-pricing_summary_20261122.md
```

| File | Written by | Read by |
|---|---|---|
| `NN_<slug>.md` | One researcher | The writer |
| `NN_<slug>.claims.json` | The researcher, then one checker | The checker, then the writer |
| `<topic>_summary_<date>.md` or `.html` | The writer | The user |

`templates/research-note-template.md` shows a note and a claims file before and after checking.

## What a run costs

Researchers and checkers each run in parallel, so the time is about the slowest researcher, plus the slowest checker, plus the writer. Tokens scale with the number of subtopics: each one adds a researcher and a checker. All three agent types are set to Sonnet; the coordinator passes another model when the user's instructions name one.

## Where the report goes

The coordinator always confirms the report on disk and gives its path. On a surface where that disk isn't the user's (chat, a cloud session), it also hands the report over in the conversation. When the user's instructions name a destination reached through a tool, it saves the report there as well. The plugin itself knows no destinations beyond a folder.

## Limits

- The checker judges a claim against the one page it cites. It doesn't look for a better source, and it can't catch a claim the researcher never listed.
- Pages behind a login or a paywall can't be opened, so facts found only there end up "Not confirmed" or `unverified`.
- Researchers don't see each other's notes. Two notes can disagree; the writer reports both sides with their sources.
- The pipeline runs once. It doesn't loop back to research gaps the writer notices.
