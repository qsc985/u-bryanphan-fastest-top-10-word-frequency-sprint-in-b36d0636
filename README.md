# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) [![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/qsc985/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) [![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/qsc985/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Counts word frequencies in the single `*.in` file under `/input` and writes
the 10 most frequent words to `/output/<same-stem>.out`, one
`<word> <count>` per line, sorted by count descending then word
lexicographically ascending (fewer than 10 distinct words prints them all).

## Algorithm

- One pass over the raw input bytes; words are bytes `> 32`, every byte
  `<= 32` (space, tab, CR, LF, ...) is a separator.
- An open-addressing hash table (linear probing) backed by typed arrays
  stores `(hash, start offset, length, count)` per slot, so no string is
  allocated per word occurrence; collisions compare bytes in place in the
  input buffer. The table grows at 70% load.
- To rank, the 10th-highest count is found with a native typed-array sort
  and only slots at or above that threshold go through the full
  count/lexicographic comparator sort. Only the final top-10 words are
  materialised as strings.

Node.js standard library only, no network.

## Run

```sh
node main.ts
```

Reads `/input/*.in`, writes `/output/<stem>.out`. For local testing,
`INPUT_DIR` and `OUTPUT_DIR` environment variables override the
directories.
