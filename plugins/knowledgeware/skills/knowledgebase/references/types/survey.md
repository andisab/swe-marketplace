# Type: survey

Compares several products, platforms, vendors or approaches in one category, so a reader can shortlist and choose. A landscape scan is the same type: the options are the approaches or camps in a field, and the site also says where the field is heading.

A survey is a full site, as long as the comparison needs. Three options may take five pages and twelve may take twenty. It is researched as deeply as a field guide.

**Use another type when** the reader already chose and needs to learn one product. That is a field guide (`field-guide.md`).

## Which options

- When the request names the options, cover exactly those.
- When it doesn't, pick the options that matter to the audience, and say on `index` how they were chosen and which ones were left out.
- Beyond about eight options, group them by approach, and profile the groups and the leading option in each.

## Pages

| Page | Required | What it holds | Questions it answers |
|---|---|---|---|
| `index` | Yes | The short answer by situation, the options at a glance, how they were chosen, a map of every page | Which one should I look at first, given my situation? What was compared, on what criteria, and as of when? |
| `comparison` | Yes | The matrix: one row per option, one column per criterion, with a date | How do the options differ on each criterion? |
| One profile page per option | Yes | The same sections in the same order on every profile (below) | What is it? Where is it strong, and where does it fall short? What does it cost? Who should pick it? |
| `how-to-choose` | Yes | Situations mapped to options, each with the criterion that decides | If I need X, which option, and why? |
| One page per criterion | When a criterion needs depth | The criterion across every option: pricing models, security and compliance, ecosystem, performance | How does this one criterion work, and where does each option stand on it? |
| `direction` | For a landscape scan; optional otherwise | Trends the sources agree on, and the disagreements with both sides cited | Where is this field going, and what is still disputed? |
| `quick-reference` | Yes | The matrix reduced to one screen, plus the traps | What was the answer again? |
| `maintenance` | Yes | The contract in `../maintenance.md`. Most facts in a survey change | Which facts go out of date, where is each one checked, and how often? |

### Profile sections

Every profile uses these sections, in this order, so two profiles can be read side by side:

1. What it is and who makes it
2. Where it is strongest
3. Where it falls short
4. Pricing and licensing
5. Maturity and momentum, as dated facts: releases, adoption, funding or backing
6. Who should pick it, and who should not
7. Sources

## Research briefs

- Write one brief per option, and give every one the same questions, so the answers compare. The profile sections above are the questions.
- Add one brief for a criterion that needs its own research across options, such as how pricing models work in this category.
- Ask for the maker's own documentation, pricing page and release notes first. Mark comparisons published by a competitor as secondary.

## Before calling it done

- Every cell in the matrix traces to a fact on a profile page with a source. A cell nobody could fill says "not published", and is never left blank or guessed.
- Every option is measured on the same criteria. A criterion that most options cannot be measured on is dropped, or kept with a note that says so.
- No option is called the best without the criterion it is best on.
- The matrix and every price, limit and version carry a date.
- `index` says how the options were chosen and which were left out.
