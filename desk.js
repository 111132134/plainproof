'use strict';
const $ = (id) => document.getElementById(id);
const draft = $('draft'),
  mirror = $('mirror'),
  P = PlainProof;
const demos = [
  `散场以后

最后一个人离开展厅时，场工老周还站在最末排。他把一张发黄的检票根夹进本子，说，后面有人反映字幕看不清。

值得注意的是，我们把投影幕往上升了十二厘米。

第二天，他特意坐回同一个位置。这次，前排那顶白帽子只遮住一条黑边。有人在散会记录上写，调整后显著提升了观众的观影体验。

老周拿笔划掉那一行，写下：“坐在第九排，终于能看见最后一行字幕了。”

我们我们后来又去看了一次。那顶白帽子的主人还在，坐得笔直。`,
  `After the last show

When the last visitor left, Len was still in the back row. The usher used a ticket stub to mark a page in his notebook. He had missed half a line of subtitles.

It is worth noting that we raised the screen twelve centimeters.

He came back the next day in order to check the same seat. A white hat in front of him barely touched the black border. The minutes said we had significantly improved the viewing experience.

Len crossed that out. "Row nine can read the last line now," he wrote.

The the white hat was there again on Friday.`,
];
const labels = {
  opening: ['句首重复', 'Opening'],
  preface: ['开场白', 'Preface'],
  recap: ['收尾', 'Recap'],
  wordy: ['绕远', 'Wordy'],
  filler: ['语气', 'Hedge'],
  vague: ['空泛', 'Vague'],
  claim: ['依据', 'Evidence'],
  contrast: ['对照', 'Contrast'],
  echo: ['重复', 'Repeat'],
  watch: ['留意', 'Watch'],
};
let en = false;
const t = (a, b) => (en ? b : a);
const nameOf = (h) => labels[h.kind][+en];
let fileName = '散场以后.txt',
  value = demos[0],
  ignored = [],
  protect = true,
  watch = [],
  selected = 0,
  hits = [];
let undo = [],
  redo = [],
  saved = value,
  lastInput = 0,
  version = 0,
  pending = 0,
  composing = false;
const changes = () => value !== saved;
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function action(label, fn, id) {
  const b = el('button', label);
  if (id) b.id = id;
  b.type = 'button';
  b.onclick = fn;
  return b;
}
function say(msg = '', error = false) {
  $('message').textContent = msg;
  $('message').classList.toggle('error', error);
}
function report(e) {
  const msg = {
    large: t(
      '稿件超过 6 万个 UTF-16 单位，请分段打开。',
      'Split the draft into fewer than 60,001 UTF-16 units.'
    ),
    binary: t('只接受 UTF-8 文本。', 'Choose UTF-8 text.'),
    watch: t('最多 24 个词，每个最多 60 个字符。', 'Use up to 24 terms, 60 characters each.'),
    stale: t('文字已改变，请重新选择。', 'The draft changed. Select the note again.'),
  };
  say(
    msg[e.message] ||
      t('无法读取这份文件，原稿已保留。', 'Could not read this file. Your draft is intact.'),
    true
  );
}
function snapshot() {
  return { value, ignored, selected, fileName, top: draft.scrollTop, anchor: draft.selectionStart };
}
function push() {
  undo.push(snapshot());
  if (undo.length > 45) undo.shift();
  redo = [];
  lastInput = 0;
}
function travel(back) {
  const src = back ? undo : redo,
    dst = back ? redo : undo;
  if (!src.length) return;
  dst.push(snapshot());
  const old = src.pop();
  ({ value, ignored, selected, fileName } = old);
  draft.value = value;
  draft.setSelectionRange(old.anchor, old.anchor);
  lastInput = 0;
  version++;
  refresh();
  draft.scrollTop = old.top;
  sync();
}
function sync() {
  mirror.scrollTop = draft.scrollTop;
}
function locate(h, focus = false) {
  const target = mirror.querySelector('.focus');
  if (!h || !target) return;
  const y = target.getBoundingClientRect().top - mirror.getBoundingClientRect().top;
  if (y < 6 || y > draft.clientHeight - 42) draft.scrollTop += y - draft.clientHeight * 0.4;
  if (focus) {
    draft.focus({ preventScroll: true });
    draft.setSelectionRange(h.start, h.end);
  }
  sync();
}
function paint() {
  const frag = document.createDocumentFragment();
  let prev = 0;
  // Keep the mirror responsive if a custom term matches thousands of times.
  const first = Math.min(Math.max(0, hits.length - 400), Math.max(0, selected - 200));
  for (let i = first; i < Math.min(hits.length, first + 400); i++) {
    const h = hits[i];
    frag.append(value.slice(prev, h.start), el('mark', h.phrase, i === selected ? 'focus' : ''));
    prev = h.end;
  }
  frag.append(value.slice(prev) + '\n');
  mirror.replaceChildren(frag);
  sync();
}
function detail() {
  const panel = $('note'),
    h = hits[selected];
  panel.replaceChildren();
  if (!h) {
    panel.append(
      el('h3', t('没有待看批注', 'No open notes')),
      el(
        'p',
        t(
          '再把稿子念一遍，留意哪一句需要停下来换气。',
          'Try reading aloud. Where do you have to pause for breath?'
        )
      )
    );
    if (ignored.length) panel.append(action(t('恢复已略过', 'Show dismissed'), restore));
    return;
  }
  const rule = el('div', nameOf(h), 'rule');
  rule.append(
    el('small', t('第 ' + h.row + ' 行 · 第 ' + h.column + ' 列', 'Ln ' + h.row + ' · Col ' + h.column))
  );
  const buttons = el('div', undefined, 'choices');
  if (h.edit !== null) {
    const fix = action(
      h.edit ? t('换成“' + h.edit + '”', 'Use “' + h.edit + '”') : t('删去这段', 'Remove'),
      () => apply(h),
      'fix'
    );
    fix.className = 'fix';
    buttons.append(fix);
  }
  buttons.append(
    action(t('保留', 'Keep'), () => dismiss(h), 'keep'),
    action(t('回原文 ↖', 'Edit ↖'), () => locate(h, true), 'focus')
  );
  panel.append(rule, el('h3', h.phrase), el('p', t(h.zh, h.en)), buttons);
}
function select(index, move = true) {
  selected = Math.max(0, Math.min(index, hits.length - 1));
  const n = hits.length;
  $('count').textContent = (n ? selected + 1 : 0) + ' / ' + n;
  $('prev').disabled = !selected;
  $('next').disabled = selected >= n - 1;
  $('export').disabled = !n;
  detail();
  const list = $('list');
  const part = document.createDocumentFragment();
  const start = Math.min(Math.max(0, n - 60), Math.max(selected - 30, 0));
  for (let i = start; i < Math.min(n, start + 60); i++) {
    const hit = hits[i];
    const b = action(undefined, () => select(i));
    b.append(el('small', 'L' + hit.row), el('span', hit.phrase), el('em', nameOf(hit)));
    b.setAttribute('aria-current', String(i === selected));
    part.append(b);
  }
  list.replaceChildren(part);
  const active = list.children[selected - start];
  if (active) {
    const y = active.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (y < 0 || y + active.offsetHeight > list.clientHeight)
      list.scrollTop += y - list.clientHeight * 0.38;
  }
  paint();
  if (move) locate(hits[selected]);
}
function refresh(near = null, move = false) {
  say();
  const skip = new Set(ignored.map((h) => h.start + '|' + h.phrase));
  hits = P.inspect(value, { watch, protect }).filter((h) => !skip.has(h.start + '|' + h.phrase));
  if (near !== null) {
    const next = hits.findIndex((h) => h.end > near);
    selected = next === -1 ? hits.length - 1 : next;
  }
  $('name').textContent = (changes() ? '✎ ' : '') + fileName;
  $('counter').textContent =
    [...value.replace(/\s/g, '')].length +
    t(' 字符', ' characters') +
    ' · ' +
    value.split('\n').length +
    t(' 行', ' lines');
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  $('restore').disabled = !ignored.length;
  select(selected, move);
}
function apply(h) {
  try {
    const next = P.revise(value, h, h.edit);
    push();
    ignored = P.shift(value, next, ignored);
    const top = draft.scrollTop;
    draft.value = value = next;
    const cursor = h.start + h.edit.length;
    draft.setSelectionRange(cursor, cursor);
    draft.scrollTop = top;
    version++;
    refresh(h.start, true);
  } catch (e) {
    report(e);
  }
}
function dismiss(h) {
  push();
  ignored = [...ignored, { start: h.start, end: h.end, phrase: h.phrase }];
  refresh(h.end, true);
}
function restore() {
  push();
  ignored = [];
  refresh(0, true);
}
function typed(event) {
  if (composing || event.isComposing) return;
  let next;
  try {
    next = P.normalize(draft.value);
  } catch (e) {
    draft.value = value;
    sync();
    report(e);
    return;
  }
  if (next === value) return;
  const now = performance.now(),
    standalone = event.inputType !== 'insertText';
  if (!lastInput || now - lastInput > 650 || standalone) push();
  lastInput = standalone ? 0 : now;
  redo = [];
  ignored = P.shift(value, next, ignored);
  value = next;
  version++;
  if (draft.value !== value) draft.value = value;
  refresh(draft.selectionStart);
}
draft.addEventListener('input', typed);
draft.addEventListener('compositionstart', () => {
  composing = true;
});
draft.addEventListener('compositionend', () => {
  composing = false;
  typed({});
});
draft.addEventListener('scroll', sync);
draft.onclick = () => {
  const i = hits.findIndex((h) => draft.selectionStart >= h.start && draft.selectionStart <= h.end);
  if (i >= 0) select(i, false);
};
draft.onkeydown = (e) => {
  if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'z' && !composing) {
    e.preventDefault();
    travel(!e.shiftKey);
  }
};
function load(text, name, clean = false) {
  if (changes() && !confirm(t('本页还有改动。要换一份稿件吗？', 'Replace this edited draft?'))) return;
  push();
  value = text;
  fileName = name;
  ignored = [];
  selected = 0;
  version++;
  if (clean) saved = value;
  draft.value = text;
  draft.scrollTop = 0;
  draft.setSelectionRange(0, 0);
  refresh();
}
async function read(file) {
  if (!file) return;
  const id = ++pending,
    rev = version;
  try {
    if (file.size > P.limit * 4) throw new Error('large');
    const text = P.normalize(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()));
    if (pending !== id) return;
    if (version !== rev) {
      report(new Error('stale'));
      return;
    }
    load(text, file.name, true);
  } catch (e) {
    if (pending === id) report(e);
  }
}
function download(name, text, type = 'text/plain') {
  const a = el('a');
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  say(t('下载请求已发出，请确认文件保存成功。', 'Download requested. Check that the file was saved.'));
}
function language() {
  document.documentElement.lang = en ? 'en' : 'zh-CN';
  document.title = t('Plainproof · 校稿', 'Plainproof · Read aloud');
  document.querySelectorAll('[data-en]').forEach((n) => {
    if (!n.dataset.zh) n.dataset.zh = n.textContent;
    n.textContent = n.dataset[en ? 'en' : 'zh'];
  });
  $('lang').textContent = t('EN', '中文');
  $('prev').setAttribute('aria-label', t('上一处', 'Previous'));
  $('next').setAttribute('aria-label', t('下一处', 'Next'));
  draft.setAttribute('aria-label', t('稿件', 'Draft'));
  draft.placeholder = t(
    '在这里写作，或放入一份 TXT、Markdown 文件。',
    'Start writing or drop a TXT or Markdown file here.'
  );
  refresh();
}
$('lang').onclick = () => {
  en = !en;
  language();
};
$('open').onclick = () => $('file').click();
$('file').onchange = () => {
  read($('file').files[0]);
  $('file').value = '';
};
window.addEventListener('dragover', (e) => {
  if (e.dataTransfer.types.includes('Files')) e.preventDefault();
});
window.addEventListener('drop', (e) => {
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  if (e.dataTransfer.files.length !== 1) {
    say(t('一次请只放一份稿件。', 'Open one draft at a time.'), true);
    return;
  }
  read(e.dataTransfer.files[0]);
});
$('example').onclick = () => load(demos[+en], t('散场以后.txt', 'After the last show.txt'), true);
$('blank').onclick = () => load('', t('新稿.txt', 'Untitled.txt'), true);
$('prev').onclick = () => select(selected - 1);
$('next').onclick = () => select(selected + 1);
$('undo').onclick = () => travel(true);
$('redo').onclick = () => travel(false);
$('restore').onclick = restore;
$('apply').onclick = () => {
  const next = $('watch').value.split('\n');
  try {
    P.inspect('', { watch: next });
  } catch (e) {
    report(e);
    return;
  }
  watch = next;
  protect = $('protect').checked;
  refresh(0, true);
  $('settings').open = false;
};
$('save').onclick = () => {
  const name =
    fileName.replace(/\.(txt|md|markdown)$/i, '') +
    t('-校稿', '-edited') +
    (/\.(md|markdown)$/i.test(fileName) ? '.md' : '.txt');
  download(name, value);
};
$('export').onclick = () => {
  const notes = hits.map(({ kind, start, end, row, column, phrase, edit, zh, en: english }) => ({
    kind,
    start,
    end,
    row,
    column,
    phrase,
    edit,
    note: t(zh, english),
  }));
  download('plainproof-notes.json', JSON.stringify(notes, null, 2) + '\n', 'application/json');
};
window.addEventListener('beforeunload', (e) => {
  if (changes()) {
    e.preventDefault();
    e.returnValue = '';
  }
});
draft.value = value;
language();
