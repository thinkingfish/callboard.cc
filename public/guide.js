// The guides' only script. It fills the reader's own names into the commands,
// adds Copy buttons, and keeps the answers in this browser. It sends nothing:
// the page's content policy blocks connections, and scripts/check-dist.mjs
// checks both. Without it the guide still works, with the example names.
const PATTERNS = {
  name: /^[a-z][a-z0-9-]*$/,
  path: /^~\/[A-Za-z0-9_][A-Za-z0-9_-]*([./]+[A-Za-z0-9_-]+)*$/,
};
const RULES = {
  name: 'Use lowercase letters, digits and -, starting with a letter. The commands show the example until then.',
  path: 'Start with ~/ and use letters, digits, and . _ - / only. The commands show the example until then.',
};
const KEY = `callboard-guide:${document.body.querySelector('[data-guide]').dataset.guide}`;
const fields = [...document.querySelectorAll('input[data-kind]')];
const radios = [...document.querySelectorAll('.guide-setup input[type="radio"]')];

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
}
function save() {
  const answers = {};
  for (const f of fields) if (f.value !== f.defaultValue) answers[f.id] = f.value;
  for (const r of radios) if (r.checked) answers[r.name] = r.value;
  try { localStorage.setItem(KEY, JSON.stringify(answers)); } catch { /* a private window: nothing is kept */ }
}
function fill(field) {
  const good = PATTERNS[field.dataset.kind].test(field.value);
  const value = good ? field.value : field.defaultValue;
  field.setAttribute('aria-invalid', String(!good));
  document.getElementById(`${field.id}-problem`).textContent = good ? '' : RULES[field.dataset.kind];
  for (const mark of document.querySelectorAll(`mark[data-name="${field.dataset.name}"]`)) {
    mark.textContent = mark.dataset.form === 'home' ? `$HOME/${value.slice(2)}` : value;
  }
}

const kept = load();
for (const f of fields) {
  if (typeof kept[f.id] === 'string') f.value = kept[f.id];
  fill(f);
  f.addEventListener('input', () => { fill(f); save(); });
}
for (const r of radios) {
  if (kept[r.name] === r.value) r.checked = true;
  r.addEventListener('change', save);
}

const said = document.getElementById('guide-said');
for (const block of document.querySelectorAll('.command')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy';
  button.addEventListener('click', async () => {
    const code = block.querySelector('code');
    try {
      await navigator.clipboard.writeText(code.textContent.trimEnd());
      button.textContent = 'Copied';
      said.textContent = 'Copied.';
    } catch {
      getSelection().selectAllChildren(code);
      button.textContent = 'Selected';
      said.textContent = 'The browser refused to copy. The command is selected: copy it with the keyboard.';
    }
    setTimeout(() => { button.textContent = 'Copy'; said.textContent = ''; }, 2500);
  });
  block.prepend(button);
}

const forget = document.getElementById('guide-forget');
forget.addEventListener('click', () => {
  try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ }
  for (const f of fields) { f.value = f.defaultValue; fill(f); }
  for (const r of radios) r.checked = r.defaultChecked;
  said.textContent = 'Your answers are gone from this browser.';
});
for (const el of document.querySelectorAll('[data-with-script]')) el.hidden = false;
for (const el of document.querySelectorAll('[data-without-script]')) el.hidden = true;
