# Research request examples

Requests that start a research-team run, and what each part of a request changes. The coordinator starts only when the request names the plugin.

## The shape of a request

```
Use research-team to research <topic> [as a <report type>] [for <editor> | as HTML] [, save it in <folder>]
```

Only the topic is needed. Everything left out gets a default: the writer picks the report type from the findings, the format is plain Markdown, and the files go under `~/Documents/Claude/Research`.

## Examples

```
Use research-team to research vector database pricing.
```

Two to five subtopics, a Markdown report of 500 to 800 words in `~/Documents/Claude/Research/reports/`.

```
research-team: compare Django, Flask and FastAPI for a new internal API, as a decision brief.
```

One subtopic per framework and one for selection criteria. The writer uses the decision brief's sections.

```
Use research-team to research the EU AI Act's obligations for model providers, for my Obsidian vault, and save it in ~/Obsidian/Research.
```

The report gets an Obsidian properties block and callouts, and the notes and the report go under `~/Obsidian/Research/`.

```
Use research-team to research what changed in PostgreSQL 18, as an HTML report.
```

A what's-new digest saved as one self-contained `.html` file.

```
research-team: a detailed technical rundown of DuckDB's extension system, about 1,500 words.
```

A named report type and a length; the coordinator passes both to the writer.

## What doesn't start a run

```
Research the latest developments in quantum computing.
```

No plugin name, so the coordinator stays out of it. That keeps a question one search can answer from starting up to eleven agents.

## Words that change the result

| In the request | Effect |
|---|---|
| "survey", "rundown", "decision brief", "landscape scan", "what's new", "summary of <source>" | Sets the report type |
| "for my Obsidian vault", "for Joplin" | Sets the Markdown profile for that editor |
| "as HTML", "an HTML report", "a web page" | One self-contained `.html` file |
| "save it in <folder>" | Notes and report go under that folder |
| A length, such as "about 1,500 words" | Replaces the 500 to 800 word default |
