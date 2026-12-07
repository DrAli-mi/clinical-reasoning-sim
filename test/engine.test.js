import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  validateCase, buildPatientPrompt, buildScoringPrompt, parseScore,
  missedSafetyChecks, toPatientChat, openingMessage, nextLevelHints,
} from "../engine/engine.js";

const load = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const rubric = load("../rubric/rubric.json");
const caseFiles = readdirSync(new URL("../cases/", import.meta.url))
  .filter((f) => f.endsWith(".json") && !f.includes("schema"));

test("every case file is valid", () => {
  assert.ok(caseFiles.length >= 2);
  for (const f of caseFiles) {
    const c = load(`../cases/${f}`);
    assert.deepEqual(validateCase(c), [], f);
  }
});

test("rubric has four domains with all four levels in English and Arabic", () => {
  assert.equal(rubric.domains.length, 4);
  for (const d of rubric.domains) {
    for (const n of ["1", "2", "3", "4"]) {
      assert.ok(d.levels[n].en && d.levels[n].ar, `${d.key} level ${n}`);
    }
  }
});

const c = load("../cases/botox-upper-face.json");

test("patient prompt includes facts in the requested language", () => {
  const en = buildPatientPrompt(c, "en");
  const ar = buildPatientPrompt(c, "ar");
  assert.match(en, /about two years/);
  assert.match(ar, /Egyptian colloquial Arabic/);
  assert.match(ar, /فكرت في الموضوع/);
});

test("chat conversion maps patient to assistant", () => {
  const chat = toPatientChat(c, [openingMessage(c), { role: "doctor", content: "Any allergies?" }]);
  assert.equal(chat.messages[0].role, "assistant");
  assert.equal(chat.messages[1].role, "user");
});

test("missed safety checks are detected", () => {
  assert.deepEqual(missedSafetyChecks(c, [{ hotspotId: "glabella" }]).map((h) => h.id), ["brow_r"]);
  assert.deepEqual(missedSafetyChecks(c, [{ hotspotId: "glabella" }, { hotspotId: "brow_r" }]), []);
});

test("scoring prompt contains rubric, answer key and missed checks", () => {
  const p = buildScoringPrompt({
    caseData: c, rubric,
    transcript: [openingMessage(c)],
    examLog: [{ hotspotId: "forehead", state: "rest" }],
    reasoning: { assessment: "x", alternatives: "", justification: "y", plan: "z" },
    lang: "ar",
  });
  for (const k of ["dataGathering", "diagnosticFormulation", "justification", "managementPlanning"]) assert.match(p, new RegExp(k));
  assert.match(p, /brow-sparing/);
  assert.match(p, /Right brow \/ lid position/);
  assert.match(p, /Arabic/);
});

test("parseScore accepts fenced JSON and rejects bad scores", () => {
  const good = "```json\n" + JSON.stringify({
    scores: { dataGathering: 3, diagnosticFormulation: 2, justification: 4, managementPlanning: 3 },
    feedback: { dataGathering: "a", diagnosticFormulation: "b", justification: "c", managementPlanning: "d" },
  }) + "\n```";
  const s = parseScore(good, rubric);
  assert.equal(s.average, 3);
  assert.equal(nextLevelHints(s, rubric).length, 3);
  assert.throws(() => parseScore({ scores: { dataGathering: 5 }, feedback: {} }, rubric), /whole number/);
});
