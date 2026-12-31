import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildFallbackDeck } from "../src/lib/fallback-parser";
import { sanitizeDeckPayload } from "../src/lib/payload-sanitizer";
import { SAMPLE_SESSIONS } from "../src/lib/samples";
import {
  SINGLE_PASS_CHAR_LIMIT,
  compactTranscript,
  splitTranscriptChunks,
} from "../src/lib/transcript-utils";

const JUDGE_ORBIT_INPUT =
  "OUTSKILL-JUDGE-ORBIT-01 — fictional planning meeting, 10 August 2026. Decision: run an internal workshop. Action: Rowan must draft OUTSKILL-JUDGE-Orbit agenda by 14 August 2026; high priority. Action: Casey must review OUTSKILL-JUDGE-Orbit slides by 17 August 2026; medium priority. Risk: the room is not confirmed. Open question: which demo should we use? The team discussed refreshments but assigned no task.";

const DISRUPTED_INPUT = `Key Outcomes
The meeting was intended to discuss the earnings upgrade and downgrade cycle and references an author, Peter Linska, associated with One Wall Street.[Citation] Due to technical issues and connection instability, the substantive discussion was interrupted.
Pending Confirmation
- Connection status: SOIC indicated a need to restart or check the connection before resuming the topic.[Citation]
- Discussion content: The actual analysis of the earnings cycle was not reached due to the early disruption.`;

const BANNED_BOILERPLATE = [
  "Convert session takeaways into tracked action items before the next check-in.",
  "Confirm owners and exact deadlines for open discussion points.",
  "Confirm unverified assumptions and key deadlines before acting on session items.",
  "Review session summary and assign next steps.",
];

describe("fallback-parser: OUTSKILL-JUDGE-ORBIT-01", () => {
  const deck = buildFallbackDeck(JUDGE_ORBIT_INPUT, "auto");

  it("extracts clean title preserving identifier without dangling label", () => {
    assert.ok(deck.title.includes("OUTSKILL-JUDGE-ORBIT-01"), `title was: ${deck.title}`);
    assert.ok(!deck.title.includes("Decision:"), `title leaked Decision label: ${deck.title}`);
  });

  it("extracts exact meeting date", () => {
    assert.equal(deck.meeting_date, "10 August 2026");
  });

  it("extracts confirmed decision cleanly", () => {
    assert.equal(deck.decisions.confirmed.length, 1);
    assert.match(deck.decisions.confirmed[0], /run an internal workshop/i);
  });

  it("extracts Rowan and Casey actions with exact due dates and priorities", () => {
    assert.equal(deck.action_items.length, 2, `actions: ${JSON.stringify(deck.action_items)}`);

    const rowan = deck.action_items.find((a) => a.owner === "Rowan");
    assert.ok(rowan, "Rowan action missing");
    assert.match(rowan.text, /draft OUTSKILL-JUDGE-Orbit agenda/i);
    assert.equal(rowan.due_date, "14 August 2026");
    assert.equal(rowan.priority, "high");

    const casey = deck.action_items.find((a) => a.owner === "Casey");
    assert.ok(casey, "Casey action missing");
    assert.match(casey.text, /review OUTSKILL-JUDGE-Orbit slides/i);
    assert.equal(casey.due_date, "17 August 2026");
    assert.equal(casey.priority, "medium");
  });

  it("does NOT turn the refreshments distractor into an action item", () => {
    const bad = deck.action_items.find((a) => /refreshment/i.test(a.text));
    assert.equal(bad, undefined, "Refreshments distractor leaked into action_items!");
  });

  it("extracts risk and open question accurately", () => {
    const risk = deck.risks_and_questions.find((r) => r.type === "risk");
    assert.ok(risk, "risk missing");
    assert.match(risk.item, /room is not confirmed/i);

    const question = deck.risks_and_questions.find((r) => r.type === "open_question");
    assert.ok(question, "open_question missing");
    assert.match(question.item, /which demo should we use\?/i);
  });

  it("contains zero hardcoded boilerplate strings", () => {
    const serialized = JSON.stringify(deck);
    for (const phrase of BANNED_BOILERPLATE) {
      assert.ok(!serialized.includes(phrase), `found boilerplate: ${phrase}`);
    }
  });

  it("extracts participants from real task owners", () => {
    assert.match(deck.attendees, /Rowan/);
    assert.match(deck.attendees, /Casey/);
  });
});

describe("fallback-parser: built-in sample sessions", () => {
  for (const sample of SAMPLE_SESSIONS) {
    it(`parses ${sample.id} cleanly with zero boilerplate`, () => {
      const deck = buildFallbackDeck(sample.text, "auto");
      assert.equal(deck.mode, sample.mode);
      assert.ok(deck.spotlight_items.length >= 3, `${sample.id}: spotlight too small`);
      assert.equal(deck.action_items.length, 4, `${sample.id}: expected 4 actions`);
      assert.ok(deck.decisions.confirmed.length >= 2, `${sample.id}: expected >=2 confirmed decisions`);
      const serialized = JSON.stringify(deck);
      for (const phrase of BANNED_BOILERPLATE) {
        assert.ok(!serialized.includes(phrase), `${sample.id}: found boilerplate: ${phrase}`);
      }
    });
  }
});

describe("fallback-parser: short disrupted meeting (no fake tasks)", () => {
  it("keeps action_items empty when none were assigned and captures pending items", () => {
    const deck = buildFallbackDeck(DISRUPTED_INPUT, "auto");
    assert.equal(deck.action_items.length, 0, `expected 0 tasks, got ${JSON.stringify(deck.action_items)}`);
    assert.ok(deck.decisions.evaluating.length >= 1, "expected pending items in evaluating");
    const serialized = JSON.stringify(deck);
    for (const phrase of BANNED_BOILERPLATE) {
      assert.ok(!serialized.includes(phrase), `found boilerplate: ${phrase}`);
    }
  });
});

describe("payload-sanitizer: defensive LLM normalization", () => {
  it("recovers valid AI payloads with minor formatting quirks instead of rejecting", () => {
    const messyGeminiJson = {
      title: "Messy AI Output",
      mode: "General Meeting",
      meeting_date: null,
      attendees: "Rowan, Casey",
      bias_or_tone: "Planning",
      tldr: "Short summary.",
      key_metrics: [
        { label: "A", value: "1" },
        { label: "B", value: "2" },
        { label: "C", value: "3" },
        { label: "D", value: "4" },
        { label: "E", value: "5" },
      ],
      highlights: [
        { theme: "T1", bullets: ["b1", "", null] },
        { theme: "Empty", bullets: [] },
      ],
      spotlight_items: Array.from({ length: 10 }, (_, i) => ({
        name_or_ticker: `Topic ${i + 1}`,
        category: null,
        stance: null,
        note_or_catalyst: "Note",
        level_or_tip: null,
      })),
      decisions: { confirmed: ["Run workshop"], evaluating: [] },
      action_items: [
        {
          task: "Draft agenda",
          owner: "Rowan",
          due: "14 August 2026",
          priority: "HIGH",
        },
      ],
      risks_and_questions: [
        { text: "Which demo?", type: "Open Question" },
      ],
      checklist: [],
    };

    const { payload, error } = sanitizeDeckPayload(messyGeminiJson, "general");
    assert.equal(error, undefined);
    assert.ok(payload);
    assert.equal(payload.mode, "general");
    assert.equal(payload.meeting_date, "Not specified");
    assert.equal(payload.key_metrics.length, 4);
    assert.equal(payload.highlights.length, 1);
    assert.equal(payload.spotlight_items.length, 8);
    assert.equal(payload.action_items[0].priority, "high");
    assert.equal(payload.action_items[0].text, "Draft agenda");
    assert.equal(payload.risks_and_questions[0].type, "open_question");
  });
});

describe("transcript-utils: compaction & chunking for real long meetings", () => {
  it("preserves full 135k-char meeting inside SINGLE_PASS_CHAR_LIMIT without truncation", () => {
    const line = "SOIC 14:01:27 Reviewing earnings acceleration and margin expansion across defense.\n\n";
    const big = `WEBVTT\n\n1\n${line.repeat(1800)}`;
    assert.ok(big.length > 130_000);
    const compacted = compactTranscript(big);
    assert.ok(!compacted.startsWith("WEBVTT"));
    assert.ok(compacted.length < SINGLE_PASS_CHAR_LIMIT);
    assert.ok(compacted.includes("14:01:27"));
  });

  it("splits ultra-long transcripts (> 350k chars) on newline boundaries", () => {
    const block = "Speaker 10:00:00 Discussion segment about quarterly execution and action items.\n";
    const huge = block.repeat(6000);
    const chunks = splitTranscriptChunks(huge, 180_000);
    assert.ok(chunks.length >= 2);
    assert.ok(chunks.every((c) => c.length <= 180_000));
  });
});
