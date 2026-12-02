#!/usr/bin/env node
// research-team is prompts, not code, so the coordinator, the three agents and
// the report-formats skill can drift apart silently: a renamed agent, a claims
// field one side stopped writing, a verdict the writer doesn't know. This test
// reads the files and checks that they still agree. No network, no model.

'use strict'

const fs = require('fs')
const path = require('path')

const PLUGIN = path.resolve(__dirname, '..')
const REPO = path.resolve(PLUGIN, '..', '..')
const read = rel => fs.readFileSync(path.join(PLUGIN, rel), 'utf8')

let failed = 0
function check(name, fn) {
  try {
    fn()
    console.log(`ok    ${name}`)
  } catch (err) {
    failed += 1
    console.log(`FAIL  ${name}\n      ${err.message}`)
  }
}
function assert(cond, message) {
  if (!cond) throw new Error(message)
}

function frontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text)
  assert(m, 'no YAML frontmatter')
  return m[1]
}
function field(fm, name) {
  const m = new RegExp(`^${name}:[ \\t]*(.*)$`, 'm').exec(fm)
  return m ? m[1].trim() : null
}
function toolList(fm, name) {
  const value = field(fm, name)
  assert(value, `no ${name}: line`)
  return value.split(',').map(s => s.trim()).filter(Boolean)
}
// Fenced blocks with the given language tag, as text.
function fenced(text, lang) {
  const out = []
  const re = new RegExp('```' + lang + '\\n([\\s\\S]*?)```', 'g')
  let m
  while ((m = re.exec(text))) out.push(m[1])
  return out
}
function jsonBlocks(text) {
  return fenced(text, 'json').map(block => JSON.parse(block))
}
function sameSet(a, b) {
  return a.length === b.length && [...a].sort().join() === [...b].sort().join()
}

const AGENTS = ['research-specialist', 'research-checker', 'research-report-writer']
const VERDICTS = ['verified', 'refuted', 'unverified']
const RESEARCHER_FIELDS = ['id', 'text', 'url', 'quote']
const CHECKER_FIELDS = [...RESEARCHER_FIELDS, 'verdict', 'note', 'asOf']
const PROFILES = ['markdown', 'obsidian', 'joplin', 'html']

const coordinator = read('skills/coordinator/SKILL.md')
const formats = read('skills/report-formats/SKILL.md')
const specialist = read('agents/research-specialist.md')
const checker = read('agents/research-checker.md')
const writer = read('agents/research-report-writer.md')
const template = read('skills/report-formats/assets/report.html')
const catalog = JSON.parse(fs.readFileSync(path.join(REPO, '.claude-plugin', 'marketplace.json'), 'utf8'))
const entry = catalog.plugins.find(p => p.name === 'research-team')

// ---- agents and catalog ----------------------------------------------------

check('every agent the coordinator starts exists, with a matching name', () => {
  for (const name of AGENTS) {
    assert(coordinator.includes(`research-team:${name}`), `the coordinator never names research-team:${name}`)
    const file = `agents/${name}.md`
    assert(fs.existsSync(path.join(PLUGIN, file)), `${file} is missing`)
    assert(field(frontmatter(read(file)), 'name') === name, `${file} has another name in its frontmatter`)
  }
})

check('the coordinator names no agent that does not exist', () => {
  const named = new Set((coordinator.match(/research-team:[a-z-]+/g) || []).map(s => s.split(':')[1]))
  for (const name of named) assert(AGENTS.includes(name), `the coordinator names research-team:${name}, which has no agent file`)
})

check('the catalog lists exactly the agent files and skill folders on disk', () => {
  assert(entry, 'research-team is not in marketplace.json')
  const agentsOnDisk = fs.readdirSync(path.join(PLUGIN, 'agents')).filter(f => f.endsWith('.md')).map(f => `./agents/${f}`)
  assert(sameSet(entry.agents, agentsOnDisk), `catalog agents ${entry.agents} differ from ${agentsOnDisk}`)
  const skillsOnDisk = fs.readdirSync(path.join(PLUGIN, 'skills')).map(d => `./skills/${d}`)
  assert(sameSet(entry.skills, skillsOnDisk), `catalog skills ${entry.skills} differ from ${skillsOnDisk}`)
})

check('each agent has the tools its job needs and no more', () => {
  const tools = name => toolList(frontmatter(read(`agents/${name}.md`)), 'tools')
  assert(sameSet(tools('research-specialist'), ['WebSearch', 'WebFetch', 'Write']), 'the researcher needs WebSearch, WebFetch and Write only')
  // The checker must not search (it judges by the cited page) and reads only the claims file.
  assert(sameSet(tools('research-checker'), ['Read', 'WebFetch', 'Write']), 'the checker needs Read, WebFetch and Write only')
  // The writer must not reach the web: the notes are its only source.
  assert(sameSet(tools('research-report-writer'), ['Glob', 'Read', 'Write', 'Skill']), 'the writer needs Glob, Read, Write and Skill only')
})

check('the coordinator can start agents, make folders and confirm files', () => {
  const tools = toolList(frontmatter(coordinator), 'allowed-tools')
  for (const tool of ['Agent', 'Task', 'Bash(mkdir:*)', 'Glob', 'Read']) assert(tools.includes(tool), `allowed-tools lacks ${tool}`)
  assert(!tools.some(t => /^Web/.test(t)), 'the coordinator must not have web tools; research is delegated')
})

check('skill descriptions fit the 1,024-character limit', () => {
  for (const [name, text] of [['coordinator', coordinator], ['report-formats', formats]]) {
    const fm = frontmatter(text)
    const m = /^description:\s*>\n([\s\S]*?)(?=\n[a-zA-Z-]+:|$)/m.exec(fm)
    assert(m, `${name}: no folded description`)
    const length = m[1].split('\n').map(s => s.trim()).join(' ').trim().length
    assert(length <= 1024, `${name}: description is ${length} characters`)
  }
})

check('the coordinator defers to no other research skill', () => {
  assert(!/multi-agent-research/.test(coordinator), 'the coordinator still mentions multi-agent-research')
  assert(!/defers? to/.test(coordinator), 'the coordinator still defers to another skill')
})

// ---- the claims file -------------------------------------------------------

check('the researcher writes a claims example with exactly the researcher fields', () => {
  const blocks = jsonBlocks(specialist)
  assert(blocks.length === 1, `expected one JSON example, found ${blocks.length}`)
  for (const claim of blocks[0]) assert(sameSet(Object.keys(claim), RESEARCHER_FIELDS), `fields are ${Object.keys(claim)}`)
})

check('the checker keeps the researcher fields and adds verdict, note and asOf', () => {
  const blocks = jsonBlocks(checker)
  assert(blocks.length === 1, `expected one JSON example, found ${blocks.length}`)
  for (const claim of blocks[0]) {
    assert(sameSet(Object.keys(claim), CHECKER_FIELDS), `fields are ${Object.keys(claim)}`)
    assert(VERDICTS.includes(claim.verdict), `example verdict is ${claim.verdict}`)
  }
})

check('the checker, the format rules and the design note use the same three verdicts', () => {
  const tableVerdicts = text => (text.match(/^\| `([a-z]+)` \|/gm) || []).map(row => /`([a-z]+)`/.exec(row)[1])
  assert(sameSet(tableVerdicts(checker), VERDICTS), `checker verdict table is ${tableVerdicts(checker)}`)
  assert(sameSet(tableVerdicts(formats), VERDICTS), `report-formats verdict table is ${tableVerdicts(formats)}`)
  const design = read('patterns/research-pipeline.md')
  for (const v of VERDICTS) assert(design.includes('`' + v + '`'), `the design note lacks ${v}`)
})

check('a claim that could not be checked is never refuted', () => {
  assert(/never `refuted`/.test(checker), 'the checker lost the rule that an unchecked claim is not refuted')
  assert(/No verdict/.test(formats), 'report-formats lost the rule for a claim with no verdict')
})

check('the checker is told to leave the note unread and not to search', () => {
  assert(/leave it unread/.test(checker), 'the checker may read the researcher note')
  assert(/Don't search for other sources/.test(checker), 'the checker may search')
  assert(/Give the checker nothing else/.test(coordinator), 'the coordinator may pass findings to the checker')
})

check('the sample note and claims files match the formats', () => {
  const sample = read('templates/research-note-template.md')
  const [before, after] = jsonBlocks(sample)
  assert(before && after, 'expected a claims file before and after checking')
  for (const claim of before) assert(sameSet(Object.keys(claim), RESEARCHER_FIELDS), `sample claim fields are ${Object.keys(claim)}`)
  for (const claim of after) assert(sameSet(Object.keys(claim), CHECKER_FIELDS), `checked sample fields are ${Object.keys(claim)}`)
  assert(sameSet([...new Set(after.map(c => c.verdict))], VERDICTS), 'the checked sample should show all three verdicts')
  for (const heading of ['## Findings', '## Sources', '## Not confirmed']) {
    assert(sample.includes(heading), `the sample note lacks ${heading}`)
    assert(specialist.includes(heading), `the researcher's note format lacks ${heading}`)
  }
})

// ---- manifests -------------------------------------------------------------

check('every agent ends with an output-manifest block the coordinator can read', () => {
  const manifest = text => {
    const m = /```output-manifest\n([\s\S]*?)```/.exec(text)
    assert(m, 'no output-manifest example')
    return m[1].split('\n').map(l => l.trim().split(':')[0]).filter(Boolean)
  }
  assert(sameSet(manifest(specialist), ['path', 'claims']), `researcher manifest keys are ${manifest(specialist)}`)
  assert(sameSet(manifest(checker), ['path', ...VERDICTS]), `checker manifest keys are ${manifest(checker)}`)
  assert(sameSet(manifest(writer), ['path', 'bytes']), `writer manifest keys are ${manifest(writer)}`)
  for (const key of ['claims:', 'verified:', 'refuted:', 'unverified:', 'bytes:']) {
    assert(coordinator.includes('`' + key), `the coordinator's manifest section lacks ${key}`)
  }
})

// ---- formats ---------------------------------------------------------------

check('the coordinator, the writer and report-formats know the same profiles', () => {
  for (const profile of PROFILES) {
    assert(coordinator.includes('`' + profile + '`'), `the coordinator lacks the ${profile} profile`)
    assert(writer.includes('`' + profile + '`'), `the writer lacks the ${profile} profile`)
  }
  for (const heading of ['**Markdown (default).**', '**Obsidian.**', '**Joplin.**', '**HTML.**']) {
    assert(formats.includes(heading), `report-formats lacks ${heading}`)
  }
})

check('report-formats lists every report type file, and every listed file exists', () => {
  const listed = (formats.match(/`references\/[a-z-]+\.md`/g) || []).map(s => s.slice(1, -1))
  const onDisk = fs.readdirSync(path.join(PLUGIN, 'skills/report-formats/references')).map(f => `references/${f}`)
  assert(sameSet(listed, onDisk), `listed ${listed} but on disk ${onDisk}`)
})

check('the HTML template is self-contained', () => {
  assert(/^<!doctype html>/i.test(template), 'no doctype')
  assert(/<html lang="[a-z-]+">/.test(template), 'no lang attribute')
  assert(/<meta name="viewport"/.test(template), 'no viewport meta')
  assert(!/<script/i.test(template), 'the template has a script')
  assert(!/<link/i.test(template), 'the template links a stylesheet or another resource')
  assert(!/@import|url\(/i.test(template), 'the template loads a resource from CSS')
  assert(!/\bsrc=/i.test(template), 'the template loads a resource by src')
  assert(/prefers-color-scheme:\s*dark/.test(template), 'no dark colours')
  assert(/@media print/.test(template), 'no print styles')
})

check('the HTML template styles every class the format rules allow, and uses no other', () => {
  const m = /Use only the classes the template styles: ([^\n]+)\./.exec(formats)
  assert(m, 'report-formats no longer lists the classes')
  const allowed = m[1].match(/`([a-z-]+)`/g).map(s => s.slice(1, -1))
  const style = /<style>([\s\S]*?)<\/style>/.exec(template)[1]
  const body = template.slice(template.indexOf('</style>'))
  for (const cls of allowed) {
    assert(new RegExp(`\\.${cls}\\b`).test(style), `the template has no style for .${cls}`)
    assert(new RegExp(`class="${cls}"`).test(body), `the template's sample doesn't show .${cls}`)
  }
  const used = new Set((body.match(/class="([a-z-]+)"/g) || []).map(s => /"(.*)"/.exec(s)[1]))
  for (const cls of used) assert(allowed.includes(cls), `the sample uses .${cls}, which the format rules don't list`)
})

check('the HTML template cites sources the way the format rules say', () => {
  const targets = (template.match(/class="cite" href="#(src-\d+)"/g) || []).map(s => /#(src-\d+)/.exec(s)[1])
  assert(targets.length > 0, 'the sample has no citation')
  for (const id of targets) assert(template.includes(`<li id="${id}">`), `citation target ${id} has no source entry`)
  assert(formats.includes('<a class="cite" href="#src-3">[3]</a>'), 'report-formats lost the citation example')
})

console.log(failed === 0 ? '\nall checks passed' : `\n${failed} check(s) failed`)
process.exit(failed === 0 ? 0 : 1)
