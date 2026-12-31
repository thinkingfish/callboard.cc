// Runs the commands of each guide (src/guides/*.md) as a reader would copy them,
// and looks for what the guide says the reader should see. One run for each
// combination of answers, each in a temporary home with its own Callboard home,
// tmux server, and repositories. Agents and GitHub are stand-ins that only
// answer what the guides ask them, so it needs no account. Commands marked
// "by hand" in a guide are not run: it checks that callboard help still names them.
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

const { values: opts } = parseArgs({ options: { callboard: { type: 'string' }, source: { type: 'string' } } });
const work = mkdtempSync(join(tmpdir(), 'callboard-guides-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const PUBLIC = 'https://github.com/thinkingfish/callboard.git';
const mirror = join(work, 'callboard.git');
execFileSync('git', ['clone', '--quiet', '--mirror', opts.source ? resolve(opts.source) : PUBLIC, mirror], { stdio: 'inherit' });

const combinations = (choices) => choices.reduce((all, c) => all.flatMap((a) => c.options.map((o) => ({ ...a, [c.id]: o.id }))), [{}]);

function home(dir, frontmatter, names) {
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

async function run(guide, answers, names, label) {
  const { frontmatter, body } = guide;
  const dir = mkdtempSync(join(work, 'run-'));
  const place = home(dir, frontmatter, names);
  if (answers.repo === 'own') ownRepository(dir, place);
  const commands = guideCommands(body, frontmatter.choices, answers).map((c) => {
    const swap = (s) => fillNames(opts.callboard ? s.replaceAll(frontmatter.callboard, opts.callboard) : s, frontmatter.names, names);
    return { ...c, text: swap(c.text), expect: c.expect.map(swap) };
  });
  const ran = commands.filter((c) => !c.byHand);
  // One shell for them all, as the reader's terminal is: cd and export last.
  const script = ran.map((c, i) => `echo "@@ ${i}"\n${c.text}\necho "@@ exit $?"`).join('\n');
  const { stdout } = await promisify(execFile)('bash', ['-c', `exec 2>&1\ncd "$HOME"\n${script}`], { env: place.env, cwd: place.h, timeout: 90_000, maxBuffer: 1 << 26 })
    .catch((e) => ({ stdout: `${e.stdout ?? ''}\n(the shell ended: ${e.message.split('\n')[0]})` }));
  const problems = [];
  ran.forEach((c, i) => {
    const part = stdout.split(`@@ ${i}\n`)[1]?.split(/^@@ (?!exit)/m)[0];
    const where = `${guide.name}.md, line ${c.line} of the text (${c.step}), ${label}`;
    if (part === undefined) return problems.push(`${where}: never ran`);
    const [output, code] = part.split(/@@ exit (\d+)/);
    const missing = c.expect.filter((e) => !seen(output, e));
    if (code !== '0') problems.push(`${where}: exit ${code}\n    ${c.text.replaceAll('\n', '\n    ')}\n  printed:\n    ${output.trim().slice(0, 1500).replaceAll('\n', '\n    ')}`);
    for (const m of missing) problems.push(`${where}: the guide says to look for ${JSON.stringify(m)}, and\n    ${c.text.replaceAll('\n', '\n    ')}\n  printed:\n    ${output.trim().slice(0, 1500).replaceAll('\n', '\n    ')}`);
  });
  const callboard = join(place.h, 'callboard', 'bin', 'callboard');
  if (existsSync(callboard)) {
    const help = execFileSync(callboard, ['help'], { env: place.env, encoding: 'utf8' });
    // Commands in the text and those marked by hand: callboard <word> [<word>] and each --flag.
    const named = [...commands.filter((c) => c.byHand).flatMap((c) => c.text.split('\n')), ...[...body.matchAll(/`(callboard [^`]+)`/g)].map((m) => m[1])];
    for (const line of new Set(named)) {
      const m = /^callboard ([a-z-]+)/.exec(line.trim());
      if (!m || m[1] === 'help') continue;
      if (!new RegExp(`^  ${m[1]}\\b`, 'm').test(help)) problems.push(`${guide.name}.md: callboard help no longer names "${m[1]}" (${line.trim()})`);
      for (const [flag] of line.matchAll(/(?<=\s)--[a-z][a-z-]+/g)) if (!help.includes(flag)) problems.push(`${guide.name}.md: callboard help no longer names ${flag} (${line.trim()})`);
    }
  } else problems.push(`${guide.name}.md, ${label}: Callboard was not installed`);
  return { problems, count: ran.length, byHand: commands.length - ran.length };
}

const OTHER = { name: (n) => `my-${n.id}-2`, path: () => '~/src/some_thing.app' };
const jobs = [];
for (const file of readdirSync('src/guides').filter((f) => f.endsWith('.md')).sort()) {
  const guide = { name: file.slice(0, -3), ...parseGuide(readFileSync(join('src/guides', file), 'utf8')) };
  const { names, choices } = guide.frontmatter;
  const example = Object.fromEntries(names.map((n) => [n.id, n.example]));
  const other = Object.fromEntries(names.map((n) => [n.id, OTHER[n.kind](n)]));
  for (const answers of combinations(choices)) for (const [values, whose] of [[example, 'example names'], [other, 'other names']]) {
    jobs.push(() => run(guide, answers, values, `${Object.entries(answers).map((a) => a.join('=')).join(' ')}, ${whose}`));
  }
}
const results = [];
const queue = [...jobs];
await Promise.all(Array.from({ length: Math.min(6, Math.max(1, availableParallelism() >> 1)) }, async () => {
  for (let job; (job = queue.shift());) results.push(await job());
}));
const problems = [...new Set(results.flatMap((r) => r.problems))];
for (const p of problems) console.error(`✗ ${p}\n`);
const total = results.reduce((n, r) => n + r.count, 0);
console.log(`${results.length} runs of ${total} command blocks, at Callboard ${opts.callboard ?? "commits the guides name"}: ${problems.length ? `${problems.length} problems` : 'each printed what its guide says'}. Up to ${Math.max(...results.map((r) => r.byHand))} blocks in a run are by hand, and were only looked up in callboard help.`);
process.exitCode = problems.length ? 1 : 0;
