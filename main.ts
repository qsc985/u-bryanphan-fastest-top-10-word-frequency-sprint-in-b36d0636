// Fastest Top-10 Word Frequency Sprint in Node.
//
// Reads the single *.in file in /input (INPUT_DIR overrides for local
// testing), counts lowercase ASCII words separated by whitespace, and
// writes the 10 most frequent words to /output/<stem>.out
// (OUTPUT_DIR overrides), one "<word> <count>" per line, sorted by
// count descending then word lexicographically ascending.
//
// Strategy: one pass over the raw bytes with an open-addressing hash
// table backed by typed arrays. No per-word string allocation: table
// slots store (hash, start offset, length, count) and collisions are
// resolved by comparing bytes in place in the input buffer. Only the
// final top-10 words are materialised as strings.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.INPUT_DIR ?? "/input";
const outputDir = process.env.OUTPUT_DIR ?? "/output";

let inName = "";
for (const name of readdirSync(inputDir)) {
  if (name.endsWith(".in")) {
    inName = name;
    break;
  }
}
if (inName === "") process.exit(0);

const buf: Buffer = readFileSync(join(inputDir, inName));
const n = buf.length;

// ---- hash table (open addressing, linear probing) ----
// Capacity: power of two scaled to input size, grown on demand.
let cap = 1024;
while (cap < n / 8 && cap < 1 << 20) cap <<= 1;
let mask = cap - 1;
let hashes = new Uint32Array(cap);
let starts = new Int32Array(cap);
let lens = new Int32Array(cap);
let counts = new Uint32Array(cap);
let distinct = 0;

function grow(): void {
  const oldHashes = hashes;
  const oldStarts = starts;
  const oldLens = lens;
  const oldCounts = counts;
  cap <<= 1;
  mask = cap - 1;
  hashes = new Uint32Array(cap);
  starts = new Int32Array(cap);
  lens = new Int32Array(cap);
  counts = new Uint32Array(cap);
  for (let i = 0; i < oldCounts.length; i++) {
    const c = oldCounts[i];
    if (c === 0) continue;
    const h = oldHashes[i];
    let idx = h & mask;
    while (counts[idx] !== 0) idx = (idx + 1) & mask;
    hashes[idx] = h;
    starts[idx] = oldStarts[i];
    lens[idx] = oldLens[i];
    counts[idx] = c;
  }
}

// ---- single scan: words are bytes > 32, separators are bytes <= 32 ----
let i = 0;
while (i < n) {
  // skip separators
  while (i < n && buf[i] <= 32) i++;
  if (i >= n) break;
  const start = i;
  let h = 0x811c9dc5;
  while (i < n && buf[i] > 32) {
    h = Math.imul(h ^ buf[i], 0x01000193);
    i++;
  }
  const len = i - start;
  h = (h ^ Math.imul(len, 0x9e3779b1)) >>> 0;

  let idx = h & mask;
  for (;;) {
    const c = counts[idx];
    if (c === 0) {
      hashes[idx] = h;
      starts[idx] = start;
      lens[idx] = len;
      counts[idx] = 1;
      distinct++;
      if (distinct * 10 > cap * 7) grow();
      break;
    }
    if (hashes[idx] === h && lens[idx] === len) {
      const s = starts[idx];
      let same = true;
      for (let k = 0; k < len; k++) {
        if (buf[s + k] !== buf[start + k]) {
          same = false;
          break;
        }
      }
      if (same) {
        counts[idx] = c + 1;
        break;
      }
    }
    idx = (idx + 1) & mask;
  }
}

// ---- collect candidates and rank them ----
// Only the top 10 matter, so when there are many distinct words first
// find the 10th-highest count (native typed-array sort of the counts)
// and keep just the slots at or above that threshold for the full
// comparator sort. Ties at the threshold are all kept, so the
// lexicographic tie-break still sees every contender.
let threshold = 1;
if (distinct > 10) {
  const allCounts = new Uint32Array(distinct);
  let m = 0;
  for (let s = 0; s < cap; s++) {
    const c = counts[s];
    if (c !== 0) allCounts[m++] = c;
  }
  allCounts.sort();
  threshold = allCounts[distinct - 10];
}
const slots: number[] = [];
for (let s = 0; s < cap; s++) {
  if (counts[s] >= threshold && counts[s] !== 0) slots.push(s);
}

function compareSlots(a: number, b: number): number {
  const ca = counts[a];
  const cb = counts[b];
  if (ca !== cb) return cb - ca;
  const la = lens[a];
  const lb = lens[b];
  const sa = starts[a];
  const sb = starts[b];
  const lim = la < lb ? la : lb;
  for (let k = 0; k < lim; k++) {
    const d = buf[sa + k] - buf[sb + k];
    if (d !== 0) return d;
  }
  return la - lb;
}

const ranked = slots.sort(compareSlots);
const top = ranked.slice(0, 10);

let out = "";
for (const s of top) {
  out += buf.toString("ascii", starts[s], starts[s] + lens[s]);
  out += " ";
  out += counts[s];
  out += "\n";
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, inName.slice(0, -3) + ".out"), out);
