import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { blocksScript, commandsOf, helpProblem, readBlocks } from './guide-run.mjs';

const run = (...texts) => readBlocks(execFileSync('bash', ['-c', blocksScript(texts)], { encoding: 'utf8' }), texts);

test('a command that fails before one that succeeds is a failure', () => {
  const [block] = run('false\necho fine');
  assert.deepEqual(block.failed, [{ command: 'false', code: 1 }]);
  assert.match(block.output, /fine/);
});
test('a command that fails into a pipe is a failure', () => {
  assert.equal(run('(echo plan; exit 3) | grep plan')[0].failed[0].code, 3);
});
test('a chain stops at the command that fails, and the next block still runs', () => {
  const [chain, next] = run('echo one &&\nfalse &&\necho two', 'echo three');
  assert.equal(chain.failed.length, 1);
  assert.doesNotMatch(chain.output, /two/);
  assert.deepEqual(next.failed, []);
});
test('commands that succeed are no failure, and cd lasts', () => {
  const blocks = run('cd /', 'pwd');
  assert.deepEqual(blocks.map((b) => b.failed), [[], []]);
  assert.match(blocks[1].output, /^\/$/m);
});
test('a block that ends the shell did not run to its end', () => {
  const blocks = run('echo a', 'exit 0', 'echo b');
  assert.deepEqual(blocks.map((b) => b === null), [false, true, true]);
});
test('a line that goes on is one command', () => {
  assert.deepEqual(commandsOf('a &&\nb\nc | \\\nd\n'), ['a &&\nb', 'c | \\\nd']);
});

const HELP = `callboard — coordinate local agent sessions

  initiative [list] [--workspace W]     the active initiatives
  initiative add <id> --workspace W --name N [--repo PATH]
  task add <initiative> [--brief TEXT]
           [--template T]
  advisor help <x> [--approve]          something else
  answer Q<id> "<answer>"               answer
  answer Q<id> --comment TEXT
  status [<task>] [--all]
`;
test('help: a subcommand that is gone is not covered by another of the same command', () => {
  assert.equal(helpProblem(HELP, 'callboard task add harvest --brief x --template y'), null);
  assert.match(helpProblem(HELP, 'callboard task discard harvest.2'), /no longer names it/);
  assert.match(helpProblem(HELP, 'callboard initiative frob x'), /no longer names it/);
  assert.equal(helpProblem(HELP, 'callboard initiative list'), null);
  assert.equal(helpProblem(HELP, 'callboard status harvest.1'), null);
});
test('help: a flag that is gone is not covered by another command that has it', () => {
  assert.match(helpProblem(HELP, 'callboard answer Q1 --approve'), /no "answer" with --approve/);
  assert.equal(helpProblem(HELP, 'callboard answer Q1 --comment "x"'), null);
});
test('help: a flag is not covered by a longer one', () => {
  assert.match(helpProblem(HELP, 'callboard task add harvest --temp x'), /with --temp/);
});
