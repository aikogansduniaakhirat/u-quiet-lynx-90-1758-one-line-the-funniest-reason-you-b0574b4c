import { mkdirSync, writeFileSync } from "node:fs";

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const GATE_MAX = 200;

// Criterion 1 is the opener: "I'm late because" makes it a late excuse before
// anything else is scored. Then one concrete scene (a bank, a transfer, a
// security question) and two flat beats. The joke is not that the bank is
// unreasonable but that he invented a pet to satisfy it and the invention was
// rejected - a bureaucracy that can tell you never had a rabbit.
const LINE =
  "I'm late because my bank logged me out mid-transfer, then asked me to prove I was me by naming my childhood pet. I invented a rabbit. The rabbit was wrong.";

// Guards mapped to the published brief. Criterion 2 bans the worn standards, so
// the field's measured dead material (cat/goose/Roomba ransom hostage, snooze,
// traffic) is a hard failure here, and an edit cannot walk back into it.
const OPENER = "I'm late because ";
const TAIL = "The rabbit was wrong.";
const REQUIRED = ["bank", "childhood pet", "rabbit"] as const;
// Three beats have to stay in order: the lock-out, the invention, the verdict.
// If an edit reorders them the last sentence stops being the punch, so the
// offsets are asserted rather than trusted.
const BEATS = ["logged me out", "I invented a rabbit.", "The rabbit was wrong."] as const;
const SATURATED =
  /\b(cat|kitten|goose|roomba|parrot|goldfish|dog|snooze|snoozing|alarm|overslept|traffic|hostage|ransom|cheerio|sock|shoe|lift|elevator)\b/i;

function compose(): string {
  const text = LINE.normalize("NFC");
  if (/[\r\n]/.test(text)) throw new Error("gate: must be a single line");
  if (text.trim().length === 0) throw new Error("gate: must not be only white space");
  if ([...text].length > GATE_MAX) throw new Error(`gate: ${[...text].length} chars > ${GATE_MAX}`);
  if (Buffer.byteLength(text, "utf8") !== [...text].length) {
    throw new Error("non-ASCII: the tie-break counts bytes, keep it ASCII");
  }
  if (!text.startsWith(OPENER)) throw new Error("criterion 1: it has to open as the late excuse");
  if (!text.endsWith(TAIL)) throw new Error("the punch must stay the last thing on the line");
  let cursor = 0;
  for (const beat of BEATS) {
    const at = text.indexOf(beat, cursor);
    if (at === -1) throw new Error(`beat out of order or missing: "${beat}"`);
    cursor = at + beat.length;
  }
  for (const part of REQUIRED) {
    if (!text.includes(part)) throw new Error(`criterion 4: lost the scene detail "${part}"`);
  }
  const drift = text.match(SATURATED);
  if (drift) throw new Error(`criterion 2: drifted into the field's worn material (${drift[0]})`);
  return text;
}

const text = compose();
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(`${OUT_DIR}/entry.txt`, text);
console.log(`chars=${[...text].length} bytes=${Buffer.byteLength(text, "utf8")}`);
console.log(text);
