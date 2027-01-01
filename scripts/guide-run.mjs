// The parts of check-guides.mjs that decide whether a command failed and
// whether callboard help still names one. scripts/guide-run.test.mjs holds
// the cases that an easier reading would let pass.

/** The commands of a block, one for each that the shell reads: a line that ends in &&, ||, | or \ goes on. */
export function commandsOf(text) {
  const out = [];
  let open = false;
  for (const line of text.split('\n')) {
    if (open) out[out.length - 1] += `\n${line}`;
    else if (line.trim()) out.push(line);
    open = /(&&|\|\|?|\\)\s*$/.test(line);
  }
  return out;
}

/** A script that runs the blocks in one shell, as a reader's terminal does, and marks every command that fails. */
export function blocksScript(texts) {
  const block = (text, i) => [`printf '\\n@@ block ${i}\\n'`,
    ...commandsOf(text).map((c, k) => `${c}\n__code=$?; [ "$__code" = 0 ] || printf '\\n@@ failed ${k} %s\\n' "$__code"`),
    `printf '\\n@@ done ${i}\\n'`].join('\n');
  // pipefail: a failed command whose output goes to another one counts.
  return ['exec 2>&1', 'set -o pipefail', ...texts.map(block)].join('\n');
}

/** What each block printed and which of its commands failed; null for a block that did not run to its end. */
export function readBlocks(stdout, texts) {
  return texts.map((text, i) => {
    const part = stdout.split(`\n@@ block ${i}\n`)[1]?.split(`\n@@ done ${i}\n`);
    if (!part || part.length < 2) return null;
    const failed = [...part[0].matchAll(/^@@ failed (\d+) (\d+)$/gm)].map((m) => ({ command: commandsOf(text)[Number(m[1])], code: Number(m[2]) }));
    return { output: part[0].replace(/\n@@ failed \d+ \d+\n/g, '\n'), failed };
  });
}

/** callboard help's entries: the words each starts with, and its whole text. A line indented by two starts one. */
function helpEntries(help) {
  const entries = [];
  for (const line of help.split('\n')) {
    if (/^ {2}[a-z]/.test(line)) entries.push({ usage: line.trim(), text: line });
    else if (/^ {3,}\S/.test(line) && entries.length) entries.at(-1).text += `\n${line}`;
  }
  return entries.map(({ usage, text }) => {
    const words = [];
    for (const word of usage.split(/ {2,}/)[0].split(' ')) {
      if (!/^[a-z][a-z-]*$/.test(word)) break;
      words.push(word);
    }
    // "initiative [list] ...": a word that may be left out, but no other may take its place.
    const optional = /^\[([a-z][a-z-]*)\]$/.exec(usage.split(' ')[words.length] ?? '')?.[1];
    return { words, optional, text };
  });
}

/** What is wrong with a command according to callboard help, or null. Its flags must all be in one entry for it. */
export function helpProblem(help, command) {
  const words = command.trim().split(/\s+/).slice(1);
  const flags = [...command.matchAll(/(?<=\s)--[a-z][a-z-]*/g)].map((m) => m[0]);
  const entries = helpEntries(help).filter((e) => {
    if (!e.words.every((w, i) => words[i] === w)) return false;
    const next = words[e.words.length];
    return !e.optional || next === undefined || next.startsWith('-') || next === e.optional;
  });
  const longest = Math.max(0, ...entries.map((e) => e.words.length));
  const named = entries.filter((e) => e.words.length === longest);
  if (!named.length) return `callboard help no longer names it`;
  const has = (e, flag) => new RegExp(`(?<![\\w-])${flag}(?![\\w-])`).test(e.text);
  if (named.some((e) => flags.every((f) => has(e, f)))) return null;
  return `callboard help names no "${named[0].words.join(' ')}" with ${flags.join(' and ')}`;
}
