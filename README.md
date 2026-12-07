# Clinical Reasoning Sim

**An open, multilingual engine and case format for AI virtual-patient simulations that teach and assess clinical reasoning.**

[العربية ↓](#بالعربي)

Clinical reasoning is hard to teach and harder to assess at scale. This project gives medical educators three reusable building blocks:

1. **A four-domain clinical-reasoning rubric** with explicit level anchors (1–4) for every domain, in English and Arabic.
2. **A case format** (JSON) for writing virtual-patient cases: what the patient says, what they reveal only when asked, what can be found on examination at rest and in motion, which regions are safety-critical, and the expert answer key.
3. **A small, model-agnostic engine** that turns a case into a virtual-patient prompt, builds a rubric-anchored scoring prompt from the trainee's conversation, examination log and written reasoning, and validates the model's score.

It works with any large language model. The engine only builds prompts and checks results; you choose the provider.

It was built for a randomized study of AI-driven simulation versus traditional simulation-based learning in dermatology training. It starts in Arabic and English because Arabic-speaking clinicians have very few tools like this, but the format is language-agnostic and designed for educators everywhere.

> ⚠️ **Educational use only.** Cases are teaching material, not clinical guidance. The included cases are drafts awaiting independent clinical peer review (`clinicalReviewStatus` in each file).

## What's inside

```
rubric/rubric.json            Four domains × four level anchors, English + Arabic
cases/case.schema.json        JSON Schema for case files
cases/botox-upper-face.json   Upper-face botulinum toxin assessment (hidden brow/lid asymmetry)
cases/botox-lower-face.json   Lower-face assessment (masseter + gummy smile + out-of-scope filler distractor)
engine/engine.js              Prompt builders, validators, score parser (no dependencies)
examples/anthropic.js         End-to-end example with the Anthropic API
test/                         Tests (node --test)
```

## The rubric

| Domain | What it measures |
|---|---|
| **Data Gathering** | Structured history and examination; separating relevant from irrelevant; finding complicating details, including safety-critical ones the patient didn't mention. |
| **Diagnostic Formulation** | Integrating findings into a correct assessment; separating coexisting problems that need different treatments. |
| **Justification of Decisions** | Making reasoning explicit; weighing alternatives; moving from intuition (System 1) to verified analysis (System 2). |
| **Management Planning** | A safe, individualized plan adjusted for complicating factors, honest about what belongs to this visit. |

Each domain has a written anchor for levels 1 (Weak) to 4 (Excellent). The scorer must choose the closest anchor instead of guessing a number, which makes scores more consistent and lets trainees see exactly what the next level looks like. Adapted from Furze et al. (2015).

## Quick start

Requires Node.js 18 or newer. No dependencies.

```bash
npm test                                   # validate cases and engine
ANTHROPIC_API_KEY=... npm run example      # run a simulated consultation in English
ANTHROPIC_API_KEY=... node examples/anthropic.js ar   # in Arabic
```

Using it in your own app:

```js
import { toPatientChat, buildScoringPrompt, parseScore, missedSafetyChecks } from "./engine/engine.js";

// 1. Virtual patient: send { system, messages } to any chat model
const { system, messages } = toPatientChat(caseData, transcript, "en");

// 2. Scoring: send the prompt, then validate the reply
const prompt = buildScoringPrompt({ caseData, rubric, transcript, examLog, reasoning, lang: "en" });
const score = parseScore(modelReply, rubric);   // throws if malformed

// 3. Flag safety-critical regions the trainee never examined
missedSafetyChecks(caseData, examLog);
```

## Writing a case

A case is one JSON file that follows `cases/case.schema.json`. Every text field is an object keyed by language code, so adding a language means adding a key:

```json
"opening": { "en": "Doctor, people keep asking if I'm tired...", "fr": "Docteur, on me demande sans cesse..." }
```

Good cases have:
- **Facts revealed only when asked.** The patient never volunteers the key finding.
- **A hidden safety point.** Something a careless trainee would miss, listed in `safetyCriticalHotspots`.
- **Findings at rest and in motion** for each examinable region.
- **A distractor** that belongs outside this visit's scope.
- **An answer key** written as expert reasoning, used only to calibrate the scorer.

Cases can be written for any specialty, not only dermatology.

## Contributing

Contributions are welcome, especially:
- new cases in any specialty (please mark them `draft` until clinically reviewed)
- translations of the rubric and cases
- clinical review of existing cases
- adapters for other model providers

Open an issue or a pull request.

## License

- **Code** (`engine/`, `examples/`, `test/`): [MIT](LICENSE)
- **Rubric and cases** (`rubric/`, `cases/`): [CC BY 4.0](LICENSE-CONTENT.md). Use and adapt freely with attribution.

## Author

Dr. Ali Essam Ibrahim. Physician (dermatology, aesthetic medicine), lecturer in medical education.

---

## بالعربي

**محرك مفتوح المصدر وفورمات حالات لمحاكاة المريض الافتراضي بالذكاء الاصطناعي، لتعليم وتقييم التفكير الإكلينيكي.**

المشروع ده بيدي أي حد بيدرّس طب 3 حاجات جاهزة للاستخدام:

1. **روبريك (rubric) للتفكير الإكلينيكي من 4 مجالات**، وكل مجال ليه وصف واضح لكل مستوى من 1 لـ 4، بالعربي والإنجليزي.
2. **فورمات للحالات (JSON)**: المريض بيقول إيه في الأول، إيه المعلومات اللي مش بيقولها غير لو اتسأل، إيه اللي بيظهر في الفحص وقت الراحة ووقت الحركة، أنهي مناطق مهمة للأمان، وإجابة الخبير.
3. **محرك صغير** بيحوّل الحالة لمريض افتراضي، وبيقيّم المحادثة والفحص وتفكير المتدرب على الروبريك، وبيتأكد إن التقييم سليم. بيشتغل مع أي نموذج ذكاء اصطناعي.

المشروع اتعمل في الأصل لدراسة بتقارن المحاكاة بالذكاء الاصطناعي بالتعليم بالمحاكاة التقليدية في تدريب أطباء الجلدية. بدأنا بالعربي والإنجليزي لأن الأطباء العرب عندهم أدوات قليلة جدًا من النوع ده، بس الفورمات مصمم إنه يشتغل بأي لغة، ولأي تخصص، ولأي حد في العالم.

> ⚠️ **للاستخدام التعليمي فقط.** الحالات مادة تعليمية مش إرشادات علاجية، والحالات الموجودة لسه مسودة لحد ما تتراجع إكلينيكيًا من طبيب مستقل.

**إزاي تساهم:** اكتب حالة جديدة في أي تخصص، أو ترجم الروبريك والحالات للغة تانية، أو راجع الحالات الموجودة إكلينيكيًا. افتح issue أو pull request.
