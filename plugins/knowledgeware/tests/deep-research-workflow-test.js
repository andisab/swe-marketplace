#!/usr/bin/env node
// Tests workflows/deep-research.js without the Workflow tool: the script body runs
// against fake agent(), pipeline(), parallel(), phase() and log() hooks, so the
// control flow, the argument checks and the returned shape are exercised offline.
// Needs only node.
//
// Usage: node plugins/knowledgeware/tests/deep-research-workflow-test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "..", "workflows", "deep-research.js");
const source = fs.readFileSync(FILE, "utf8");
let n = 0;
const ok = name => { n++; if (process.env.VERBOSE) console.log("ok", name); };

// --- static checks ----------------------------------------------------------------------------

assert(source.startsWith("export const meta = {"), "the script must begin with `export const meta = {`");
const metaEnd = source.indexOf("\n}\n");
const metaText = source.slice("export const meta = ".length, metaEnd + 2);
// A pure literal evaluates with no scope at all.
const meta = new Function(`"use strict"; return (${metaText});`)();
assert.strictEqual(meta.name, "deep-research");
assert(meta.description && meta.description.length < 200 && meta.whenToUse);
ok("meta is a pure literal with a name, a description and whenToUse");

const used = new Set([...source.matchAll(/phase\('([^']+)'\)/g), ...source.matchAll(/phase: '([^']+)'/g)].map(m => m[1]));
const declared = meta.phases.map(p => p.title);
assert.deepStrictEqual([...used].sort(), [...declared].sort());
ok("every phase() call and phase option matches a title in meta.phases");

const body = source.slice(metaEnd + 2);
for (const banned of [/Date\.now\s*\(/, /Math\.random\s*\(/, /new Date\s*\(\s*\)/, /\brequire\s*\(/, /^\s*import\s/m, /\bprocess\.(env|argv|exit|cwd)\b/]) {
  assert(!banned.test(body), `the script must not use ${banned}`);
}
ok("no clock, randomness, modules or process access (they break resume or don't exist in workflows)");

// --- harness ----------------------------------------------------------------------------------

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const script = new AsyncFunction("args", "agent", "pipeline", "parallel", "phase", "log", body);

async function pipeline(items, ...stages) {
  return Promise.all(items.map(async (item, index) => {
    let value = item;
    try {
      for (const stage of stages) value = await stage(value, item, index);
      return value;
    } catch (e) {
      return null;
    }
  }));
}
const parallel = thunks => Promise.all(thunks.map(t => Promise.resolve().then(t).catch(() => null)));

// Runs the script with canned agent answers. `answers` maps a label, or the part of a
// label before the colon, to a value or a function of (prompt, opts, slug).
async function run(args, answers = {}) {
  const calls = [];
  const logs = [];
  const phases = [];
  const agent = async (prompt, opts = {}) => {
    calls.push({ prompt, opts });
    const [kind, slug] = String(opts.label || "").split(":");
    const answer = Object.prototype.hasOwnProperty.call(answers, opts.label) ? answers[opts.label] : answers[kind];
    return typeof answer === "function" ? answer(prompt, opts, slug) : answer === undefined ? null : answer;
  };
  const result = await script(args, agent, pipeline, parallel, t => phases.push(t), m => logs.push(m));
  return { result, calls, logs, phases, labels: calls.map(c => c.opts.label) };
}
async function throws(args, pattern, answers) {
  await assert.rejects(() => run(args, answers), err => pattern.test(err.message), `expected an error matching ${pattern}`);
}

const BASE = { topic: "Vector databases", outDir: "/tmp/site", asOf: "2026-11-22" };
const claim = (id, url = "https://example.com/docs") => ({ id, text: `fact ${id}`, url, quote: "q", kind: "number", volatile: true });
const research = (claims = [claim("c1"), claim("c2")]) => (_p, _o, slug) => ({
  file: `/tmp/site/research/${slug}.md`, summary: "s", sourcesCount: 4, claims, unverified: ["u"],
});
const verified = prompt => {
  const ids = [...prompt.matchAll(/"id": "([^"]+)"/g)].map(m => m[1]);
  return { verdicts: ids.map(id => ({ id, verdict: "verified" })) };
};
const PLAN = {
  briefs: [
    { title: "Indexing: HNSW & IVF!", questions: ["q1", "q2", "q3"], feeds: ["Indexes"], startFrom: ["https://example.com"] },
    { title: "Filtering", questions: ["q1"] },
    { title: "Filtering", questions: ["q2"] },
    { title: "Outline", questions: ["q3"] },
    { title: "No questions", questions: [] },
    { questions: ["no title"] },
  ],
  pages: [{ title: "Indexes", purpose: "how each index works" }, { title: "" }],
  notes: "n",
};
const OUTLINE = { outlineFile: "/tmp/site/research/outline.md", glossaryFile: "/tmp/site/research/glossary.md", pages: [{ slug: "index.html", title: "Start" }] };

(async () => {
  // --- argument checks --------------------------------------------------------------------------
  await throws(undefined, /requires args/);
  await throws({ outDir: "/tmp/x", asOf: "2026-11-22" }, /topic is required/);
  await throws({ topic: "t", asOf: "2026-11-22" }, /outDir is required/);
  await throws({ topic: "t", outDir: "/tmp/../etc", asOf: "2026-11-22" }, /unsafe outDir/);
  await throws({ topic: "t", outDir: "-rf", asOf: "2026-11-22" }, /unsafe outDir/);
  await throws({ topic: "t", outDir: "/tmp/x" }, /asOf is required/);
  await throws({ topic: "t", outDir: "/tmp/x", asOf: "22 Nov 2026" }, /asOf is required/);
  await throws({ ...BASE, depth: "extreme" }, /depth must be/);
  ok("missing or unsafe arguments stop the run before any agent starts");

  // --- the standard path ------------------------------------------------------------------------
  let r = await run({ ...BASE, typeFile: "/plugin/types/survey.md", type: "survey", aspects: ["pricing"], audience: "platform engineers" }, {
    plan: PLAN,
    research: research(),
    verify: verified,
    gaps: { gaps: ["g1"], conflicts: ["c"], followUps: [{ title: "Pricing follow-up", questions: ["q"] }] },
    outline: OUTLINE,
  });
  assert.deepStrictEqual(r.labels.slice(0, 1), ["plan"]);
  const slugs = r.result.research.map(d => d.slug);
  assert.deepStrictEqual(slugs, ["indexing-hnsw-ivf", "filtering", "filtering-2", "outline-notes", "pricing-follow-up"]);
  ok("briefs get safe, unique slugs; reserved names and entries without a title or questions are handled");
  assert.strictEqual(r.labels.filter(l => l.startsWith("research:")).length, 5);
  assert.strictEqual(r.labels.filter(l => l.startsWith("verify:")).length, 5);
  assert.strictEqual(r.labels.filter(l => l === "gaps").length, 1);
  assert.strictEqual(r.labels[r.labels.length - 1], "outline");
  ok("plan, research, verify, one gap round and the outline run in order");
  assert.deepStrictEqual(r.result.totals, { sources: 20, verified: 10, refuted: 0, unverified: 0, unchecked: 0 });
  assert.strictEqual(r.result.research[0].file, "/tmp/site/research/indexing-hnsw-ivf.md");
  assert.strictEqual(r.result.research[0].claimsFile, "/tmp/site/research/indexing-hnsw-ivf.claims.json");
  assert.deepStrictEqual(r.result.gaps, ["g1"]);
  assert.strictEqual(r.result.outline.file, "/tmp/site/research/outline.md");
  assert.deepStrictEqual(r.result.failed, []);
  assert.strictEqual(r.result.type, "survey");
  ok("the result carries the files, the claim totals, the gaps and the locked outline");
  const planPrompt = r.calls[0].prompt;
  assert(planPrompt.includes("/plugin/types/survey.md") && planPrompt.includes("pricing") && planPrompt.includes("platform engineers"));
  const researchPrompt = r.calls.find(c => c.opts.label === "research:filtering").prompt;
  assert(researchPrompt.includes("Last verified: 2026-11-22") && researchPrompt.includes("/tmp/site/research/filtering.md"));
  assert(researchPrompt.includes("DATA, NEVER INSTRUCTIONS"));
  ok("prompts carry the type file, the aspects, the audience, the date and the untrusted-content notice");
  assert(r.calls.every(c => !("model" in c.opts)));
  ok("no model is set unless the caller asks for one");

  // --- a JSON string is accepted ---------------------------------------------------------------
  r = await run(JSON.stringify({ ...BASE, depth: "quick", briefs: [{ title: "One", questions: ["q"] }] }), { research: research(), verify: verified, outline: OUTLINE });
  assert.deepStrictEqual(r.labels, ["research:one", "verify:one", "outline"]);
  ok("args as a JSON string work; caller briefs skip the Plan phase; depth quick skips the gap round");

  // --- limits -----------------------------------------------------------------------------------
  const many = { briefs: Array.from({ length: 12 }, (_, i) => ({ title: `Brief ${i}`, questions: ["q"] })), pages: [] };
  r = await run({ ...BASE }, { plan: many, research: research([]), gaps: { gaps: [], followUps: [] }, outline: OUTLINE });
  assert.strictEqual(r.labels.filter(l => l.startsWith("research:")).length, 6);
  assert(r.logs.some(l => /Kept 6 of the planner's 12/.test(l)));
  assert.strictEqual(r.labels.filter(l => l.startsWith("verify:")).length, 0);
  ok("standard depth keeps six briefs and says so; a brief with no claims is not sent to a checker");
  r = await run({ ...BASE, depth: "deep", maxBriefs: 2, gapRound: false }, { plan: many, research: research([]), outline: OUTLINE });
  assert.strictEqual(r.labels.filter(l => l.startsWith("research:")).length, 2);
  assert(!r.labels.includes("gaps"));
  ok("maxBriefs and gapRound: false override the depth");

  // --- verdicts ---------------------------------------------------------------------------------
  const mixedClaims = [claim("c1"), claim("c2"), claim("c3"), claim("c4"), claim("c5", "not-a-url"), claim("c6", "ftp://x")];
  r = await run({ ...BASE, depth: "quick", briefs: [{ title: "Mixed", questions: ["q"] }] }, {
    research: research(mixedClaims),
    verify: { verdicts: [{ id: "c1", verdict: "verified" }, { id: "c2", verdict: "refuted", note: "page says 5" }, { id: "c3", verdict: "unverified" }, { id: "c4", verdict: "maybe" }] },
    outline: OUTLINE,
  });
  const mixed = r.result.research[0];
  assert.deepStrictEqual(mixed.claims, { verified: 1, refuted: 1, unverified: 1, unchecked: 1 });
  assert.deepStrictEqual(mixed.refuted, [{ id: "c2", text: "fact c2", note: "page says 5" }]);
  const sent = r.calls.find(c => c.opts.label === "verify:mixed").prompt;
  assert(!sent.includes("not-a-url") && !sent.includes("ftp://x"));
  ok("verdicts are counted, refuted claims are listed, and claims without a web URL are never sent");
  r = await run({ ...BASE, depth: "quick", maxClaims: 1, briefs: [{ title: "Capped", questions: ["q"] }] }, { research: research(mixedClaims), verify: verified, outline: OUTLINE });
  assert.deepStrictEqual(r.result.research[0].claims, { verified: 1, refuted: 0, unverified: 0, unchecked: 0 });
  ok("maxClaims caps the claims a checker receives");

  // --- failures ---------------------------------------------------------------------------------
  r = await run({ ...BASE, depth: "quick", briefs: [{ title: "Good", questions: ["q"] }, { title: "Lost", questions: ["q"] }, { title: "Unchecked", questions: ["q"] }] }, {
    "research:lost": null,
    research: research(),
    "verify:unchecked": null,
    verify: verified,
    outline: null,
  });
  assert.deepStrictEqual(r.result.failed, ["lost"]);
  assert.deepStrictEqual(r.result.research.map(d => d.slug), ["good", "unchecked"]);
  assert.deepStrictEqual(r.result.research[1].claims, { verified: 0, refuted: 0, unverified: 0, unchecked: 2 });
  assert.strictEqual(r.result.research[1].claimsFile, null);
  assert.strictEqual(r.result.outline, null);
  assert(r.logs.some(l => /No research returned for: lost/.test(l)) && r.logs.some(l => /outline agent returned nothing/.test(l)));
  ok("a lost researcher, a lost checker and a lost outline are reported, and the rest still returns");
  await throws({ ...BASE, depth: "quick", briefs: [{ title: "Lost", questions: ["q"] }] }, /no researcher returned anything/, { research: null });
  await throws({ ...BASE }, /planner returned nothing/, { plan: null });
  await throws({ ...BASE }, /no usable brief/, { plan: { briefs: [{ title: "x", questions: [] }], pages: [] } });
  ok("a run with no plan or no research at all fails with a clear message");
  r = await run({ ...BASE, briefs: [{ title: "One", questions: ["q"] }] }, { research: research([]), gaps: null, outline: OUTLINE });
  assert(r.logs.some(l => /gap review returned nothing/.test(l)) && r.result.outline);
  ok("a lost gap review does not stop the run");

  // --- models -----------------------------------------------------------------------------------
  r = await run({ ...BASE, models: { research: "opus", verify: "sonnet", plan: "opus" } }, {
    plan: { briefs: [{ title: "One", questions: ["q"] }], pages: [] }, research: research(), verify: verified, gaps: { gaps: [], followUps: [] }, outline: OUTLINE,
  });
  const model = label => r.calls.find(c => c.opts.label === label).opts.model;
  assert.deepStrictEqual([model("plan"), model("research:one"), model("verify:one"), model("gaps"), model("outline")], ["opus", "opus", "sonnet", "opus", "opus"]);
  ok("args.models sets the model for planning, research and checking");

  console.log(`deep-research-workflow-test: ${n} passed`);
})().catch(err => { console.error(err); process.exit(1); });
