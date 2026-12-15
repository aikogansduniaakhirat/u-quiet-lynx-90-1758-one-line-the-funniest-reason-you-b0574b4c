import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// make.fun bounty: one line, the funniest reason you are running late today.
// Gate: a single line, 1..200 characters, no CR/LF.
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const GATE_MAX = 200;
const ENTRY_FILE = "entry.txt";

// How the line is built, in the order a reader meets it:
//   the opener      "I'm late because" - criterion 1 wants the excuse itself, so
//                   the first four words already answer the brief.
//   the scene       a bank, a transfer halfway through, a security question: one
//                   concrete situation rather than a list of complaints.
//   the invention   he makes up a childhood pet to pass the check.
//   the verdict     "The rabbit was wrong." Six syllables of bureaucracy telling
//                   him the thing he invented never existed.
// The comedy is that the obstacle is not unreasonable, it is correct.
const LINE =
  "I'm late because my bank logged me out mid-transfer, then asked me to prove I was me by naming my childhood pet. I invented a rabbit. The rabbit was wrong.";

const OPENER = "I'm late because ";
const PUNCH = "The rabbit was wrong.";
// The three beats have to survive any later edit, in this order: if they are
// reordered the last sentence stops being the punch line.
const BEATS = ["logged me out", "I invented a rabbit.", PUNCH];
// Scene details criterion 4 asks for; losing one turns the line into a shrug.
const SCENE = ["bank", "childhood pet", "rabbit"];
// Criterion 2 bans the material this field has already used to death. These are
// hard failures, not style notes: an edit cannot walk back into them.
const WORN =
  /(cat|kitten|goose|roomba|parrot|goldfish|snooze|snoozing|alarm|oversle\w*|traffic|hostage|ransom|cheerio|sock|shoe|elevator|lift|left my wallet)/i;

function compose(): string {
  const text = LINE.normalize("NFC");

  if (text.trim().length === 0) throw new Error("gate: the line must not be blank");
  if (/[\r\n]/.test(text)) throw new Error("gate: the line must be one line");
  const chars = [...text].length;
  if (chars > GATE_MAX) throw new Error(`gate: ${chars} characters, the cap is ${GATE_MAX}`);
  // The tie-break counts bytes, so the line stays ASCII: a smart quote would
  // cost two bytes for one character and shift the count under our feet.
  if (Buffer.byteLength(text, "utf8") !== chars) {
    throw new Error("gate: the line must stay ASCII, a byte and a character are counted alike");
  }

  if (!text.startsWith(OPENER)) throw new Error("criterion 1: it has to open as the late excuse");
  if (!text.endsWith(PUNCH)) throw new Error("the punch has to stay the last thing on the line");

  let cursor = 0;
  for (const beat of BEATS) {
    const at = text.indexOf(beat, cursor);
    if (at === -1) throw new Error(`beat missing or out of order: "${beat}"`);
    cursor = at + beat.length;
  }
  for (const detail of SCENE) {
    if (!text.includes(detail)) throw new Error(`criterion 4: lost the scene detail "${detail}"`);
  }
  const worn = text.match(WORN);
  if (worn) throw new Error(`criterion 2: leaned on the field's worn material (${worn[0]})`);

  return text;
}

const text = compose();
mkdirSync(OUT_DIR, { recursive: true });
const target = `${OUT_DIR}/${ENTRY_FILE}`;
writeFileSync(target, text, "utf8");

// Read back what actually landed on disk: the grader reads the file, not this
// process's memory, so a broken write must fail here rather than be graded.
const readback = readFileSync(target, "utf8");
if (readback !== text) throw new Error(`gate: ${ENTRY_FILE} does not hold the composed line`);

console.log(`chars=${[...text].length} bytes=${Buffer.byteLength(text, "utf8")}`);
console.log(text);
