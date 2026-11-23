---
name: coordinator
description: >
  Runs the research-team plugin's research pipeline from the main thread: splits
  a topic into 2-5 subtopics, starts one research-team:research-specialist per
  subtopic in parallel, has research-team:research-checker agents re-open the
  cited pages behind each note's key claims, then has
  research-team:research-report-writer write one short cited report, as Markdown
  (plain, Obsidian or Joplin) or as a single HTML file.

  Activate ONLY when the user names this plugin: "use research-team",
  "research-team: research X", "run the research-team coordinator", "research X
  with the research-team plugin".

  Do NOT activate for a generic "research X" request, for a question one web
  search answers, or for a multi-page field guide, knowledge base or survey site.

allowed-tools: Agent, Task, Bash(mkdir:*), Glob, Read
---

Run the research-team pipeline in the main conversation: plan the subtopics, start the agents, confirm on disk what each one wrote, and hand over the report. The research, the checking and the writing are the agents' work. Don't search the web or write the report yourself, because the report is only as trustworthy as the separation between the agent that found a fact, the agent that re-read its source and the agent that wrote it up.

> **Needs the research-team plugin.** The researchers, the checker and the report writer are the plugin's agents. If `research-team:research-specialist` isn't among the subagent types you can start, the skill was installed on its own (for example from a skills directory): tell the user it needs the whole plugin, `/plugin install research-team --marketplace andisab/swe-marketplace`, and stop.

This is a skill and not an agent because a subagent can't start subagents. Run it here; don't hand the orchestration to another agent.

## Tools

- **Agent** (called `Task` in older versions): starts the three agent types. Always use the full names `research-team:research-specialist`, `research-team:research-checker` and `research-team:research-report-writer`; bare names don't resolve across plugins.
- **Bash**, for one `mkdir -p` per run and nothing else.
- **Glob**: confirms that the files the agents name exist.
- **Read**: for a malformed manifest, and for handing the finished report over (see "Hand over the report"). Don't read the notes to summarize them yourself.

When the request or the user's own instructions name a model for subagents or for research, pass it as `model` on every agent you start. Otherwise leave `model` out and each agent uses its own setting.

## The run

### 1. Settle the request and say what you'll do

From the request, and from the user's own instructions where the request is silent, settle:

- **Subtopics:** 2 to 5 that don't overlap and together cover the topic. Give each a file name `NN_slug.md` with a two-digit index and a short kebab-case slug, such as `01_pricing.md`.
- **Report type:** the one the user asked for (survey, rundown, decision brief, landscape scan, what's new, source summary), or leave it to the writer.
- **Format profile:** `obsidian` when the request mentions Obsidian or a vault, `joplin` when it mentions Joplin, `html` when it asks for HTML or a web page, otherwise `markdown`.
- **Base folder:** the folder the request names ("save it in ~/Obsidian/Research"), otherwise `~/Documents/Claude/Research`. Below, `<base>` is this folder.

Then tell the user in one line: the subtopics, the report type if set, the profile and the base folder. Start without waiting for an answer. Ask only when the request contradicts itself.

### 2. Create this run's folders

Each run keeps its notes in a folder of its own, so the writer never reads notes from an earlier run on another topic.

1. Pick a run id, `<topic-slug>_<YYYYMMDD>`, such as `vector-database-pricing_20261122`.
2. Glob `<base>/research_notes/<run-id>*/*.md` once. If it lists notes inside `<run-id>/`, an earlier run used that id: add `-2` (then `-3`, and so on) until the folder holds no notes.
3. Create the folders with exactly one call: `mkdir -p <base>/research_notes/<run-id> <base>/reports`. If the call is refused, carry on: the agents' own writes create the folders.

### 3. Research, in parallel

Start one `research-team:research-specialist` per subtopic, all in a single response so they run at the same time. Each prompt holds:

- the subtopic and the questions to answer;
- the note path, `<base>/research_notes/<run-id>/<NN>_<slug>.md`;
- the claims path, the same name ending in `.claims.json`;
- today's date;
- a reminder to end with an `output-manifest` block.

Wait for every researcher before going on.

### 4. Confirm the notes, with one retry

Glob `<base>/research_notes/<run-id>/*` once. For each subtopic:

- **OK:** the researcher returned a manifest and its note is in the Glob result.
- **MISSING:** a manifest came back, but the note isn't on disk.
- **NO_MANIFEST:** no manifest came back.

Start each subtopic that isn't OK once more, with the same prompt, in parallel when there are several. Then Glob again. If a subtopic still isn't OK, don't go on: tell the user which subtopics failed and why, and stop.

A note with no claims file beside it is still OK. Its facts go into the report unchecked, and you say so at the end.

### 5. Check the claims, in parallel

Start one `research-team:research-checker` per claims file on disk, all in a single response. Each prompt holds only:

- the path of that one claims file;
- today's date;
- a reminder to end with an `output-manifest` block.

Give the checker nothing else: not the topic's findings, not the note's path. It judges each claim by the page the claim cites.

Wait for every checker, and add up the `verified`, `refuted` and `unverified` counts from their manifests. A checker that returns no manifest isn't retried; its claims stay without a verdict and count as not checked.

### 6. Write the report

Start one `research-team:research-report-writer`. Its prompt holds:

- the run folder, `<base>/research_notes/<run-id>/`, and an instruction to read nothing outside it;
- the exact report path, `<base>/reports/<topic-slug>_summary_<date>.<ext>`, where `<date>` is the run id's date with its suffix, if it has one, and `<ext>` is `html` for the `html` profile and `md` for the others;
- the format profile, and the report type and length when the user asked for them;
- today's date;
- a reminder to end with an `output-manifest` block.

### 7. Confirm the report

Take `path:` from the writer's manifest and confirm with Glob on `<base>/reports/*` that the file exists. Use the path from the manifest, never one you composed. If the file isn't there, say so and stop.

## Hand over the report

1. Give the verified path, and one line of counts: claims verified, unverified, corrected or dropped, and not checked.
2. **When the files aren't on the user's computer,** the path alone is no use to them. That is the case in chat on claude.ai and in the Claude apps and in any cloud session, where the files live in a workspace the user can't open. Signs of it: the environment describes a sandbox, a container or a remote session, or the home folder is a generic one such as `/root` or `/home/user`. In Claude Code on the user's machine the path is enough. Otherwise also hand the report over in the conversation: Read it, then give it through whatever this surface offers for a file, such as an attachment or an artifact. When there is nothing like that, put the full Markdown report in your reply, or an HTML report in a fenced code block the user can save.
3. **When the request or the user's instructions name a place reached through a tool,** such as a notes app, a document library or a drive, save the finished report there with that tool once it is confirmed on disk, and name that place as well. If the instructions leave a choice open (which notebook, which collection), ask once.

When unsure whether the user can open the path, do both: give the path and hand over the file.

## Output manifests

Every agent ends its reply with this block, with exactly three backticks and the tag `output-manifest`:

    ```output-manifest
    path: /absolute/path/to/the/file.md
    ```

- A researcher adds `claims: <path>` for its claims file.
- A checker's `path:` is the claims file, followed by `verified:`, `refuted:` and `unverified:` counts.
- The writer adds `bytes: <integer>`.

Find the block by its opening line and read the `path:` line. A reply without the block, or with a different fence, counts as a failed delegation.

## Subtopic examples

| Request | Subtopics |
|---|---|
| "Use research-team to research vector database pricing" | one per pricing model (serverless, provisioned, self-hosted), free tiers and limits |
| "research-team: compare Django, Flask and FastAPI for a new internal API" | Django, Flask, FastAPI, selection criteria |
| "Use research-team on the EU AI Act's obligations for model providers, as an HTML report" | who counts as a provider, the obligations, the timeline, enforcement and penalties |

## What you say

Keep your own text short: one line when you start (step 1), then the hand-over. Between them the work happens in tool calls. A failure gets one plain sentence naming what failed.
