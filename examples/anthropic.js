// Example: run one simulated consultation and score it with the Anthropic API.
// Usage:  ANTHROPIC_API_KEY=... node examples/anthropic.js [en|ar]
// Any other model provider works the same way: the engine only builds prompts.

import { readFileSync } from "node:fs";
import {
  toPatientChat, openingMessage, buildScoringPrompt, parseScore, nextLevelHints, t,
} from "../engine/engine.js";

const lang = process.argv[2] ?? "en";
const load = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const rubric = load("../rubric/rubric.json");
const caseData = load("../cases/botox-upper-face.json");
const MODEL = process.env.MODEL ?? "claude-sonnet-5-5";

async function ask(system, messages) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ model: MODEL, max_tokens: 1500, system, messages }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.content.map((b) => b.text ?? "").join("");
}

const transcript = [openingMessage(caseData, lang)];
console.log(`Patient: ${transcript[0].content}\n`);

for (const q of [
  lang === "ar" ? "أهلاً بيكي. عندك أي حساسية أو عملتي أي حقن قبل كده؟" : "Welcome. Any allergies or previous injections?",
  lang === "ar" ? "لاحظتي أي فرق بين الحاجبين أو الجفنين؟" : "Have you noticed any difference between your brows or eyelids?",
]) {
  transcript.push({ role: "doctor", content: q });
  console.log(`Doctor: ${q}`);
  const { system, messages } = toPatientChat(caseData, transcript, lang);
  const reply = await ask(system, messages);
  transcript.push({ role: "patient", content: reply });
  console.log(`Patient: ${reply}\n`);
}

const prompt = buildScoringPrompt({
  caseData, rubric, transcript, lang,
  examLog: [
    { hotspotId: "forehead", state: "animated" },
    { hotspotId: "glabella", state: "animated" },
    { hotspotId: "brow_r", state: "rest" },
  ],
  reasoning: {
    assessment: "Mixed static/dynamic upper-face lines; mild right brow/lid asymmetry.",
    alternatives: "Filler for static lines deferred.",
    justification: "Right lid sits lower at rest; frontalis may be compensating.",
    plan: "Conservative, asymmetric frontalis dosing sparing the lower band; superficial glabellar injection.",
  },
});

const score = parseScore(await ask("Reply with JSON only.", [{ role: "user", content: prompt }]), rubric);
console.log("Scores:", score.scores, "average:", score.average.toFixed(2));
for (const d of rubric.domains) console.log(`\n${t(d.label, lang)}: ${score.feedback[d.key]}`);
console.log("\nNext level:", nextLevelHints(score, rubric, lang));
