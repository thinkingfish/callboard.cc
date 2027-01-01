// Homes in which a guide's commands must stop, and leave what was there alone.
// check-guides.mjs runs each, with the same commands that a reader copies.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** A repository with work in it: a README of its own, one staged change, and one that is not. */
function checkout(path, env) {
  const git = (...args) => execFileSync('git', ['-C', path, ...args], { env, encoding: 'utf8' });
  mkdirSync(path, { recursive: true });
  git('init', '--quiet', '--initial-branch=work');
  writeFileSync(join(path, 'README.md'), 'Do not lose me\n');
  git('add', '.');
  git('commit', '--quiet', '--message', 'Mine');
  writeFileSync(join(path, 'staged.txt'), 'staged\n');
  git('add', 'staged.txt');
  writeFileSync(join(path, 'loose.txt'), 'not staged\n');
  // status first: it may refresh the index, which is no change to what the index holds.
  return () => JSON.stringify([git('status', '--porcelain'), git('for-each-ref'), git('rev-parse', 'HEAD'), git('symbolic-ref', 'HEAD'), git('ls-files', '--stage'),
    git('config', '--local', '--list'), readFileSync(join(path, 'README.md'), 'utf8'), existsSync(join(path, '.git', 'review-feedback'))]);
}
const inStep = (commands, n) => commands.filter((c) => c.step.startsWith(`${n}. `) && !c.byHand).map((c) => c.text);
const callboard = (t, ...args) => execFileSync(join(t.h, 'callboard', 'bin', 'callboard'), args, { env: t.env, encoding: 'utf8' });

export const TRAPS = {
  setup: [
    {
      what: 'the practice folder is a repository with work in it',
      answers: { repo: 'practice' },
      async run(t) {
        const state = checkout(t.repo, t.env), before = state();
        const [make] = await t.blocks(inStep(t.commands, 6).slice(0, 1));
        t.expect(make.failed.length > 0 && /File exists/.test(make.output), `it did not stop:\n${make.output}`);
        t.expect(state() === before, 'the repository changed');
        t.expect(!existsSync(join(t.dir, 'hub.git')), 'it was published');
      },
    },
    ...['practice', 'own'].map((repo) => ({
      what: `the ${repo} folder cannot be entered, and the terminal is in another repository`,
      answers: { repo },
      async run(t) {
        // A file where the folder should be: neither mkdir nor cd can succeed.
        mkdirSync(join(t.repo, '..'), { recursive: true });
        writeFileSync(t.repo, 'a file\n');
        const elsewhere = join(t.h, 'elsewhere');
        const state = checkout(elsewhere, t.env), before = state();
        const earlier = [...inStep(t.commands, 3), ...inStep(t.commands, 5)], later = [...inStep(t.commands, 6), ...inStep(t.commands, 8)];
        const blocks = (await t.blocks([...earlier, ...later], { cwd: elsewhere }));
        t.expect(blocks.slice(0, earlier.length).every((b) => b && !b.failed.length), 'the steps before it failed');
        t.expect(blocks.slice(earlier.length).every((b) => b?.failed.length), 'a command went on in the other repository');
        t.expect(state() === before, 'the other repository changed');
        t.expect(!existsSync(join(t.dir, 'hub.git')), 'the other repository was published');
        t.expect(!/harvest/.test(callboard(t, 'initiative', 'list')), 'the other repository was registered');
      },
    })),
    {
      what: 'the group belongs to another workspace',
      answers: { repo: 'own' },
      async run(t) {
        t.own();
        const other = join(t.h, 'elsewhere');
        checkout(other, t.env);
        await t.blocks(inStep(t.commands, 3));
        callboard(t, 'workspace', 'set', 'theirs', '--claude', join(t.h, '.claude'), '--codex', join(t.h, '.codex'));
        callboard(t, 'initiative', 'add', 'harvest', '--workspace', 'theirs', '--name', 'harvest', '--repo', other);
        const before = callboard(t, 'initiative', 'list');
        const earlier = ['export PATH="$HOME/callboard/bin:$PATH"', ...inStep(t.commands, 5), ...inStep(t.commands, 6)];
        // All of step 8, as by a reader who does not stop at the error.
        const blocks = await t.blocks([...earlier, ...inStep(t.commands, 8)]);
        const [add] = blocks.slice(earlier.length);
        t.expect(blocks.slice(0, earlier.length).every((b) => b && !b.failed.length), 'the steps before it failed');
        t.expect(add?.failed.length && /exists already/.test(add.output), `it did not stop:\n${add?.output}`);
        t.expect(/0 open tasks/.test(before) && callboard(t, 'initiative', 'list') === before, 'the other workspace got the task');
      },
    },
    {
      what: 'the reader copies the command that shows the change, and has not read it yet',
      async run(t) {
        const diff = t.commands.filter((c) => /^git diff /m.test(c.text)), ack = t.commands.filter((c) => /callboard ack/.test(c.text));
        t.expect(diff.length === 1 && diff[0].text.trim().split('\n').length === 1, 'the block with git diff does more than show the change');
        t.expect(ack.length === 1 && ack[0].text.trim() === 'callboard ack harvest.1', 'callboard ack is not in a block of its own');
      },
    },
    {
      what: 'a question of another task is open, and the reader copies an answer as it stands',
      async run(t) {
        // Callboard finds a question by its number alone, in any workspace. So no command may name a real one.
        t.expect(!/callboard answer(ed)? Q\d/.test(t.body), 'a command names a real question');
        const answers = t.commands.filter((c) => /callboard answer/.test(c.text)).map((c) => c.text);
        const [, ...blocks] = await t.blocks([...inStep(t.commands, 3).slice(0, 1), ...answers]);
        t.expect(blocks.length > 0 && blocks.every((b) => b?.failed.length && /expected Q<number>/.test(b.output)), `Callboard took the placeholder:\n${blocks.map((b) => b?.output).join('')}`);
      },
    },
    {
      what: 'there is a ~/callboard already',
      async run(t) {
        const state = checkout(join(t.h, 'callboard'), t.env), before = state();
        const [install] = await t.blocks(inStep(t.commands, 3).slice(0, 1));
        t.expect(install.failed.length > 0, 'it did not stop');
        t.expect(state() === before, 'the folder changed');
      },
    },
    {
      what: 'the terminal has another account set',
      async run(t) {
        // Stand-ins that say which account they would open.
        for (const [tool, name] of [['claude', 'CLAUDE_CONFIG_DIR'], ['codex', 'CODEX_HOME']]) writeFileSync(join(t.dir, 'bin', tool), `#!/bin/bash\necho "${tool} uses \${${name}-the default}"\n`);
        const signIns = t.commands.filter((c) => c.step.startsWith('4. ')).map((c) => c.text);
        const blocks = await t.blocks(signIns, { env: { CLAUDE_CONFIG_DIR: join(t.h, 'other'), CODEX_HOME: join(t.h, 'other') } });
        t.expect(blocks.length === 2 && blocks.every((b) => /uses the default/.test(b?.output)), `it opened the other account:\n${blocks.map((b) => b?.output).join('')}`);
      },
    },
    {
      what: "the guide's Callboard commit does not exist",
      async run(t) {
        const { problems } = await t.wrongPin();
        t.expect(problems.some((p) => /exit \d+ from\n\s+git clone/.test(p)), 'the check did not see that the checkout failed');
        t.expect(problems.some((p) => /ran at Callboard/.test(p)), 'the check did not see which commit it ran at');
      },
    },
  ],
};
