// Runs the commands of each guide (src/guides/*.md) as a reader would copy them,
// and looks for what the guide says the reader should see. One run for each
// combination of answers, each in a temporary home with its own Callboard home,
// tmux server, and repositories. Agents and GitHub are stand-ins that only
// answer what the guides ask them, so it needs no account. Commands marked
// "by hand" in a guide are not run: it checks that callboard help still names them.
// Then it sets the traps of guide-traps.mjs: homes in which a command must stop.
//
//   node scripts/check-guides.mjs                   at the commit each guide names
//   node scripts/check-guides.mjs --callboard main  at another one: does a guide still hold?
//   --source DIR    get Callboard from this clone instead of GitHub
import { execFile, execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { fillNames, guideCommands, seen } from '../src/lib/guides.ts';
import { parseGuide } from './guide-file.mjs';
import { blocksScript, helpProblem, readBlocks } from './guide-run.mjs';
import { TRAPS } from './guide-traps.mjs';

const { values: opts } = parseArgs({ options: { callboard: { type: 'string' }, source: { type: 'string' } } });
const work = mkdtempSync(join(tmpdir(), 'callboard-guides-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const PUBLIC = 'https://github.com/thinkingfish/callboard.git';
const mirror = join(work, 'callboard.git');
execFileSync('git', ['clone', '--quiet', '--mirror', opts.source ? resolve(opts.source) : PUBLIC, mirror], { stdio: 'inherit' });
/** The whole commit ID of a branch or commit, or what was given if there is none: then the guide's checkout fails. */
function commitOf(ref) {
  for (const name of [`refs/heads/${ref}`, ref]) {
    try { return execFileSync('git', ['-C', mirror, 'rev-parse', '--verify', '--quiet', `${name}^{commit}`], { encoding: 'utf8' }).trim(); } catch { /* the next one */ }
  }
  return ref;
}

const combinations = (choices) => choices.reduce((all, c) => all.flatMap((a) => c.options.map((o) => ({ ...a, [c.id]: o.id }))), [{}]);

function home(dir, names) {
  const h = join(dir, 'home'), bin = join(dir, 'bin');
  for (const d of [h, bin, join(dir, 'tmux'), join(h, '.claude'), join(h, '.codex')]) mkdirSync(d, { recursive: true, mode: 0o700 });
  const tool = (name, text) => { writeFileSync(join(bin, name), `#!/bin/bash\n${text}\n`); chmodSync(join(bin, name), 0o755); };
  tool('claude', 'echo "0.0.0 (Claude Code)"');
  tool('codex', 'echo "codex-cli 0.0.0"');
  tool('node', `exec '${process.execPath}' "$@"`);
  // gh repo create --private --source . --push: a bare repository beside the home stands in for GitHub.
  tool('gh', `case "$1 $2" in
  "auth status") echo "  Logged in to github.com account reader" ;;
  "repo create") [ "$*" = "repo create --private --source . --push" ] || { echo "stand-in gh: unexpected: $*" >&2; exit 1; }
    git init --quiet --bare --initial-branch=main '${dir}/hub.git' && git remote add origin '${dir}/hub.git' && git push --quiet --set-upstream origin main ;;
  *) echo "stand-in gh: unexpected: $*" >&2; exit 1 ;;
esac`);
  writeFileSync(join(h, '.gitconfig'), `[user]\n\tname = Reader\n\temail = reader@example.com\n[url "${mirror}"]\n\tinsteadOf = ${PUBLIC}\n[advice]\n\tdetachedHead = false\n`);
  const env = { HOME: h, PATH: `${bin}:/usr/local/bin:/usr/bin:/bin`, TMUX_TMPDIR: join(dir, 'tmux'), TERM: 'xterm', LANG: 'C.UTF-8', SHELL: '/bin/bash' };
  const repo = names.repo && join(h, names.repo.slice(2));
  return { env, h, repo };
}

/** A reader who chose their own repository has one, with an origin. */
function ownRepository(dir, { env, repo }) {
  const git = (...args) => execFileSync('git', args, { env, cwd: repo, stdio: 'pipe' });
  mkdirSync(repo, { recursive: true });
  git('init', '--quiet', '--initial-branch=main');
  writeFileSync(join(repo, 'README.md'), '# Mine\n');
  git('add', '.');
  git('commit', '--quiet', '--message', 'Start');
  git('init', '--quiet', '--bare', join(dir, 'hub.git'));
  git('remote', 'add', 'origin', join(dir, 'hub.git'));
  git('push', '--quiet', '--set-upstream', 'origin', 'main');
}

/** Runs blocks in one shell, as the reader's terminal is: cd and export last. */
async function runBlocks(place, texts, { cwd = place.h, env = {} } = {}) {
  const { stdout } = await promisify(execFile)('bash', ['-c', blocksScript(texts)], { env: { ...place.env, ...env }, cwd, timeout: 90_000, maxBuffer: 1 << 26 })
    .catch((e) => ({ stdout: e.stdout ?? '' }));
  return readBlocks(stdout, texts);
}

/** The commands for these answers and names, at the commit under test. */
function commandsFor({ frontmatter, body }, answers, names, commit) {
  const swap = (s) => fillNames(s.replaceAll(frontmatter.callboard, commit), frontmatter.names, names);
  return guideCommands(body, frontmatter.choices, answers).map((c) => ({ ...c, text: swap(c.text), expect: c.expect.map(swap) }));
}

async function run(guide, answers, names, label, commit) {
  const { body } = guide;
  const dir = mkdtempSync(join(work, 'run-'));
  const place = home(dir, names);
  if (answers.repo === 'own') ownRepository(dir, place);
  const commands = commandsFor(guide, answers, names, commit);
  const ran = commands.filter((c) => !c.byHand);
  const blocks = await runBlocks(place, ran.map((c) => c.text));
  const problems = [];
  const indent = (s) => s.trim().slice(0, 1500).replaceAll('\n', '\n    ');
  ran.forEach((c, i) => {
    const where = `${guide.name}.md, line ${c.line} of the text (${c.step}), ${label}`;
    if (!blocks[i]) return problems.push(`${where}: did not run to its end`);
    const { output, failed } = blocks[i];
    for (const f of failed) problems.push(`${where}: exit ${f.code} from\n    ${indent(f.command)}\n  the block printed:\n    ${indent(output)}`);
    for (const e of c.expect) if (!seen(output, e)) problems.push(`${where}: the guide says to look for ${JSON.stringify(e)}, and\n    ${indent(c.text)}\n  printed:\n    ${indent(output)}`);
  });
  const installed = join(place.h, 'callboard');
  if (existsSync(join(installed, 'bin', 'callboard'))) {
    const head = execFileSync('git', ['-C', installed, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    if (head !== commit) problems.push(`${guide.name}.md, ${label}: ran at Callboard ${head}, not ${commit}`);
    const help = execFileSync(join(installed, 'bin', 'callboard'), ['help'], { env: place.env, encoding: 'utf8' });
    // Commands in the text and those marked by hand.
    const named = [...commands.filter((c) => c.byHand).flatMap((c) => c.text.split('\n')), ...[...body.matchAll(/`(callboard [^`]+)`/g)].map((m) => m[1])];
    for (const line of new Set(named.map((l) => l.trim()))) {
      if (!/^callboard [a-z]/.test(line) || line === 'callboard help') continue;
      const problem = helpProblem(help, line);
      if (problem) problems.push(`${guide.name}.md: ${line}: ${problem}`);
    }
  } else problems.push(`${guide.name}.md, ${label}: Callboard was not installed`);
  return { problems, count: ran.length, byHand: commands.length - ran.length };
}

/** A trap: a home in which some of the guide's commands must stop, and change nothing that was there. */
async function spring(guide, trap, commit) {
  const names = Object.fromEntries(guide.frontmatter.names.map((n) => [n.id, n.example]));
  const answers = { ...Object.fromEntries(guide.frontmatter.choices.map((c) => [c.id, c.options[0].id])), ...trap.answers };
  const dir = mkdtempSync(join(work, 'trap-'));
  const place = home(dir, names);
  const problems = [];
  await trap.run({
    dir, ...place, body: guide.body,
    commands: commandsFor(guide, answers, names, commit),
    own: () => ownRepository(dir, place),
    blocks: (texts, options) => runBlocks(place, texts, options),
    wrongPin: () => run(guide, answers, names, 'a commit that does not exist', '0'.repeat(40)),
    expect: (ok, what) => { if (!ok) problems.push(`${guide.name}.md, trap "${trap.what}": ${what}`); },
  });
  return { problems, count: 0, byHand: 0 };
}

const OTHER = { name: (n) => `my-${n.id}-2`, path: () => '~/src/some_thing.app' };
const jobs = [];
let traps = 0;
for (const file of readdirSync('src/guides').filter((f) => f.endsWith('.md')).sort()) {
  const guide = { name: file.slice(0, -3), ...parseGuide(readFileSync(join('src/guides', file), 'utf8')) };
  const { names, choices } = guide.frontmatter;
  const example = Object.fromEntries(names.map((n) => [n.id, n.example]));
  const other = Object.fromEntries(names.map((n) => [n.id, OTHER[n.kind](n)]));
  const commit = commitOf(opts.callboard ?? guide.frontmatter.callboard);
  for (const answers of combinations(choices)) for (const [values, whose] of [[example, 'example names'], [other, 'other names']]) {
    jobs.push(() => run(guide, answers, values, `${Object.entries(answers).map((a) => a.join('=')).join(' ')}, ${whose}`, commit));
  }
  for (const trap of TRAPS[guide.name] ?? []) { traps++; jobs.push(() => spring(guide, trap, commit)); }
}
const results = [];
const queue = [...jobs];
await Promise.all(Array.from({ length: Math.min(6, Math.max(1, availableParallelism() >> 1)) }, async () => {
  for (let job; (job = queue.shift());) results.push(await job());
}));
const problems = [...new Set(results.flatMap((r) => r.problems))];
for (const p of problems) console.error(`✗ ${p}\n`);
const total = results.reduce((n, r) => n + r.count, 0);
console.log(`${results.length - traps} runs of ${total} command blocks, at Callboard ${opts.callboard ?? "commits the guides name"}: ${problems.length ? `${problems.length} problems` : 'each printed what its guide says'}. Up to ${Math.max(...results.map((r) => r.byHand))} blocks in a run are by hand, and were only looked up in callboard help. ${traps} traps: ${problems.length ? 'see above' : 'each command stopped where it must'}.`);
process.exitCode = problems.length ? 1 : 0;
