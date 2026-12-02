# Type: field guide

A working reference on one subject that a practitioner keeps open: how to decide, how to do it and what goes wrong. Handbooks, runbook sites, study guides and knowledge bases are this type too. It is the default when a request names no other type.

**Use another type when** the reader has to choose between several products, platforms or approaches. That is a survey (`survey.md`).

## Pages

The site is as long as the subject needs. Order the pages by what the reader does, not by where the material came from.

| Page | Required | What it holds | Questions it answers |
|---|---|---|---|
| `index` | Yes | The short answer, how to use the guide, a map of every page | What is this? Who is it for? What are the few things to know first? Where do I start? |
| One page per decision or task | Yes | One decision or task, from the big choice down to the detail | What is it and why does it exist? When do I use it, and when not? What are the trade-offs? What do people get wrong? How does it behave in production? |
| Procedure pages | When the subject has processes | A numbered sequence first, then the detail of each step | What do I do, in what order? How do I know a step worked? What do I do when it fails? |
| `quick-reference` | Yes | Numbers, limits, traps and checklists on one page | What is the number, the limit or the command I came back for? |
| `maintenance` | When the site holds facts that change | The contract in `../maintenance.md` | Which facts go out of date, where is each one checked, and how often? |
| Glossary page | Optional | Terms the subject uses in a special sense | What does this word mean here? |

## Research briefs

- Write one brief per domain of the subject, not one per page. A domain usually feeds several pages.
- Give each brief the questions from the table above that its pages must answer, made specific to the topic.
- Ask for the official documentation first, then engineering sources with first-hand experience.

## Before calling it done

- Every decision page states what to choose on. A recommendation that traces to no stated constraint or measured number is labelled a preference.
- Every volatile fact carries a dated stamp and appears in the maintenance page's master table.
- A reader who opens only `index` and `quick-reference` can act.
- The page map on `index` lists every page.
