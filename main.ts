import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Character classes for the email pass, one bit each:
//   1 = may appear in an email local part  [A-Za-z0-9._%+-]
//   2 = may appear in an email domain      [A-Za-z0-9.-]
//   4 = is a letter                        [A-Za-z]
const cls = new Uint8Array(256);
for (let c = 48; c <= 57; c++) cls[c] = 3;
for (let c = 65; c <= 90; c++) cls[c] = 7;
for (let c = 97; c <= 122; c++) cls[c] = 7;
cls[46] = 3; // '.' local and domain
cls[45] = 3; // '-' local and domain
cls[95] = 1; // '_' local only
cls[37] = 1; // '%' local only
cls[43] = 1; // '+' local only

// The email pattern /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g is
// the slow pass when run as a regex: at every word character the engine
// greedily eats a run, fails to find '@', and backtracks. This scan finds
// each '@' directly and derives the same match the regex would take:
//
// - For a given '@', any match using it must start inside the run of
//   local-part characters ending just before it, and the leftmost such
//   start (the run's start, or the resume point after the previous
//   match) is the one the regex reaches first.
// - After the '@', the domain part is greedy, so it gives back
//   characters until the rightmost dot that still has at least two
//   letters after it; the match then ends after that letter run.
// - If an '@' yields no match, no start before it can match through a
//   later '@' either, because '@' itself is not a local-part character,
//   so scanning resumes just past it.
// Matches therefore come out leftmost-first and non-overlapping, exactly
// as replace with the g flag produces them.
function redactEmails(s: string): string {
  const n = s.length;
  let pos = 0;
  let last = 0;
  let parts: string[] | null = null;
  for (;;) {
    const at = s.indexOf('@', pos);
    if (at < 0) break;
    if (at <= pos || !(cls[s.charCodeAt(at - 1)] & 1)) {
      pos = at + 1;
      continue;
    }
    let start = at - 1;
    while (start > pos && (cls[s.charCodeAt(start - 1)] & 1)) start--;
    let q = at + 1;
    while (q < n && (cls[s.charCodeAt(q)] & 2)) q++;
    let end = -1;
    for (let d = q - 1; d >= at + 2; d--) {
      if (
        s.charCodeAt(d) === 46 &&
        (cls[s.charCodeAt(d + 1)] & 4) &&
        (cls[s.charCodeAt(d + 2)] & 4)
      ) {
        let e = d + 3;
        while (e < n && (cls[s.charCodeAt(e)] & 4)) e++;
        end = e;
        break;
      }
    }
    if (end < 0) {
      pos = at + 1;
      continue;
    }
    if (parts === null) parts = [];
    parts.push(s.slice(last, start), '[EMAIL]');
    last = end;
    pos = end;
  }
  if (parts === null) return s;
  parts.push(s.slice(last));
  return parts.join('');
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const names = readdirSync(inDir);
let name = names[0];
for (const candidate of names) {
  if (candidate.endsWith('.in')) {
    name = candidate;
    break;
  }
}

// Work on the raw bytes as a latin1 string. Every character the three
// patterns name is ASCII, and a byte of a multi-byte UTF-8 character is
// a non-word character here just as the decoded character is, so word
// boundaries and matches are identical, while every untouched byte --
// CR LF line ends, a missing final newline, non-ASCII text -- round
// trips exactly.
const text = readFileSync(inDir + '/' + name).toString('latin1');

// The brief's order: keys first, then emails on the result, then cards.
// The key and card patterns have no backtracking problem, so the native
// regex engine runs them faster than a hand-written scan.
const keyed = text.replace(/(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, '[KEY]');
const emailed = redactEmails(keyed);
const done = emailed.replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, '[CARD]');

const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
writeFileSync(outDir + '/' + outName, Buffer.from(done, 'latin1'));
