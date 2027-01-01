// How a guide's Markdown (src/guides/*.md) is read. The page that shows a guide
// (src/pages/guides/[guide].astro) and the script that runs its commands
// (scripts/check-guides.mjs) both use this file, so what a reader copies is what
// was run. Plain TypeScript with no Astro imports: Node runs it as it is.
//
// The Markdown a reader's agent gets is the same file without its front matter.
// HTML comments, which no Markdown reader shows, mark the parts:
//
//   <!-- if: agents=claude|codex -->  ... <!-- end -->   shown for those answers
//   <!-- text only -->  ... <!-- end -->                 left out of the page
//   <!-- fixes -->  ... <!-- end -->                     a list; each item opens to its fix
//   <!-- by hand: why -->                                the next commands need a person or an
//                                                        agent, so check-guides does not run them

/** A field the reader fills in. */
export interface GuideName {
  id: string;
  label: string;
  /** name: a workspace or the like. path: a folder below the reader's home. */
  kind: 'name' | 'path';
  example: string;
  /** The answers that need it, as in a part's condition. Without it, all do. */
  if?: string;
}
export interface GuideChoice {
  id: string;
  label: string;
  /** The first option is the one chosen when the page opens. */
  options: { id: string; label: string }[];
}
export interface GuideFrontmatter {
  title: string;
  description: string;
  order: number;
  /** The Callboard commit the guide's commands were run at. */
  callboard: string;
  /** The day they were. */
  checked: string;
  names: GuideName[];
  choices: GuideChoice[];
}

/** What a field accepts; public/guide.js holds the same two patterns, and check-dist compares them. */
export const NAME_PATTERNS = { name: '^[a-z][a-z0-9-]*$', path: '^~/[A-Za-z0-9_][A-Za-z0-9_-]*([./]+[A-Za-z0-9_-]+)*$' };

const COMMENT = /<!--\s*(if:\s*([^>]*?)|text only|fixes|end|by hand:[^>]*?)\s*-->/g;

/** The options a condition names, as option ids: "agents=claude|codex" is agents-claude and agents-codex. */
export function conditionOptions(condition: string, choices: GuideChoice[]): string[] {
  const m = /^([\w-]+)=([\w-]+(?:\|[\w-]+)*)$/.exec(condition.trim());
  const choice = m && choices.find((c) => c.id === m[1]);
  if (!m || !choice) throw new Error(`Unknown condition in a guide: ${condition}`);
  return m[2]!.split('|').map((o) => {
    if (!choice.options.some((x) => x.id === o)) throw new Error(`Unknown answer in a guide: ${condition}`);
    return `${choice.id}-${o}`;
  });
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The text of a code element with each example name marked, for guide.js to fill in. */
function markNames(html: string, names: GuideName[]): string {
  for (const n of names) {
    const mark = (text: string, form: string) => `<mark data-name="${n.id}" data-form="${form}">${text}</mark>`;
    if (n.kind === 'path') {
      const below = n.example.slice(2);
      html = html.replaceAll(`$HOME/${below}`, () => mark(`$HOME/${below}`, 'home')).replaceAll(n.example, () => mark(n.example, 'tilde'));
    } else {
      html = html.replace(new RegExp(`(?<![\\w-])${escapeRegExp(n.example)}(?![\\w-])`, 'g'), () => mark(n.example, 'name'));
    }
  }
  return html;
}

/** The page's HTML for a guide, from what Astro compiled its Markdown to. */
export function guideHtml(compiled: string, fm: GuideFrontmatter): string {
  const closers: string[] = [];
  let html = compiled.replace(/<!--\s*text only\s*-->[\s\S]*?<!--\s*end\s*-->/g, '');
  html = html.replace(/<!--\s*fixes\s*-->\s*<ul>([\s\S]*?)<\/ul>\s*<!--\s*end\s*-->/g, (_, items: string) =>
    items.replace(/<li>\s*(?:<p>)?<strong>([\s\S]*?)<\/strong>([\s\S]*?)<\/li>/g, (_item, what: string, fix: string) =>
      `<details><summary>${what}</summary><div>${fix.includes('</p>') ? `<p>${fix}` : `<p>${fix}</p>`}</div></details>`));
  html = html.replace(COMMENT, (all, kind: string, condition: string | undefined) => {
    if (condition !== undefined) {
      closers.push('</div>');
      return `<div data-if="${conditionOptions(condition, fm.choices).join(' ')}">`;
    }
    if (kind === 'end') return closers.pop() ?? (() => { throw new Error('A guide has an <!-- end --> with nothing to end'); })();
    if (kind.startsWith('by hand')) return '';
    throw new Error(`A guide has a part this page cannot read: ${all}`);
  });
  if (closers.length) throw new Error('A guide has a part with no <!-- end -->');
  html = html.replace(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g, (_, code: string) =>
    `<div class="command"><pre tabindex="0"><code>${code}</code></pre></div>`);
  html = html.replace(/(<code>)([\s\S]*?)(<\/code>)/g, (_, a: string, code: string, b: string) => a + markNames(code, fm.names) + b);
  return html;
}

/** One block of commands, as the checker runs it. */
export interface GuideCommand {
  line: number;
  step: string;
  text: string;
  /** Why check-guides does not run it, if it does not. */
  byHand: string | null;
  /** What the guide says the reader should see: each piece must be in the output, in which … stands for anything. */
  expect: string[];
}

/** The commands a reader with these answers sees, in order. */
export function guideCommands(body: string, choices: GuideChoice[], answers: Record<string, string>): GuideCommand[] {
  const out: GuideCommand[] = [];
  const shown: boolean[] = [];
  let step = '', byHand: string | null = null, text: string[] | null = null, start = 0;
  const lines = body.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!, bare = line.trim();
    if (text) {
      if (bare !== '```') { text.push(line.slice(Math.min(line.length - line.trimStart().length, start))); continue; }
      if (shown.every(Boolean)) out.push({ line: i - text.length, step, text: text.join('\n'), byHand, expect: [] });
      text = null;
      byHand = null;
      continue;
    }
    const comment = /^<!--\s*(.*?)\s*-->$/.exec(bare)?.[1];
    if (comment?.startsWith('if:')) {
      const options = conditionOptions(comment.slice(3), choices);
      shown.push(options.some((o) => Object.entries(answers).some(([c, a]) => o === `${c}-${a}`)));
    } else if (comment === 'text only' || comment === 'fixes') shown.push(false);
    else if (comment === 'end') shown.pop();
    else if (comment?.startsWith('by hand:')) byHand = comment.slice(8).trim();
    else if (bare.startsWith('## ')) step = bare.slice(3);
    else if (bare === '```sh') { text = []; start = line.length - line.trimStart().length; }
    else if (bare.startsWith('You should see') && shown.every(Boolean)) {
      const last = out.at(-1);
      if (last) last.expect.push(...[...bare.matchAll(/`([^`]+)`/g)].map((m) => m[1]!));
    }
  }
  return out;
}

/** Whether the output holds a piece of what the guide shows; … stands for anything on the line. */
export function seen(output: string, piece: string): boolean {
  return new RegExp(piece.split('…').map(escapeRegExp).join('.*')).test(output);
}

/** The text with the reader's own names in place of the examples, as guide.js fills them in. */
export function fillNames(text: string, names: GuideName[], values: Record<string, string>): string {
  const html = markNames(text, names);
  return html.replace(/<mark data-name="([\w-]+)" data-form="(\w+)">([\s\S]*?)<\/mark>/g, (_, id: string, form: string, example: string) => {
    const v = values[id];
    return v === undefined ? example : form === 'home' ? `$HOME/${v.slice(2)}` : v;
  });
}
