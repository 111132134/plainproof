/* Offsets use UTF-16, like textarea.selectionStart. Files never leave the browser. */
const PlainProof = (() => {
  const limit = 60000;
  const rules = [
    // A proposed edit replaces only the marked span. A null edit needs a human.
    [
      'preface',
      /(?:需要指出的是|值得注意的是|不难发现|显而易见的是|众所周知|毋庸置疑|可以看出)[，,：:]\s*/gu,
      '',
      '试着直接说下一句。它还站得住吗？',
      'Try starting with the claim. Does it stand on its own?',
    ],
    [
      'recap',
      /(?:总而言之|综上所述|总体而言|总的来说|简而言之|归根结底)[，,：:]\s*/gu,
      '',
      '删掉这句开场白，再读结尾。',
      'Read the ending without this signpost.',
    ],
    [
      'wordy',
      /在这个过程中[，,]\s*/gu,
      '',
      '如果时间顺序已经清楚，可以省掉。',
      'If the sequence is clear, this transition can go.',
    ],
    [
      'wordy',
      /在[^，。！？\n]{1,16}的背景下/gu,
      null,
      '把时间或事件说具体。读者需要知道发生了什么变化。',
      'Name the event or date that changed things.',
    ],
    [
      'filler',
      /(?:可以说|毫无疑问)[，,]\s*/gu,
      '',
      '去掉语气词，看看原来的判断还准确吗。',
      'Check whether the claim is still accurate without this hedge.',
    ],
    [
      'wordy',
      /(?:进行了一次|进行了)测试/gu,
      '测试了',
      '用“测试”作动词。检查后面有没有宾语。',
      'Use a direct verb. Check the object of the sentence.',
    ],
    [
      'wordy',
      /具有重要的?意义/gu,
      null,
      '说清谁会因此做出不同的决定。',
      'Who would make a different decision as a result?',
    ],
    [
      'vague',
      /(?:全面赋能|深度赋能|赋能|颠覆性|全方位|多维度|重塑格局|降本增效|一站式|闭环管理|打造闭环|遥遥领先|双向奔赴|高质量发展)/gu,
      null,
      '换成一个动作或一次可核实的变化。',
      'Describe an action or an observable change.',
    ],
    [
      'claim',
      /(?:显著|大幅|极大地|大大)(?:提升|提高|降低|减少|改善|增加|缩短)/gu,
      null,
      '有实测数就写出前后值。没有数据时，说说你看见了什么。',
      'Use a measured before and after, or describe what you saw.',
    ],
    [
      'contrast',
      /不是[^。！？\n]{1,44}?[，,]?\s*而是/gu,
      null,
      '这两件事真的互斥吗？如果前半句没有人主张，可以直接写后半句。',
      'Is anyone arguing for the first claim? Try the second on its own.',
    ],
    [
      'preface',
      /\b(?:it is (?:important|worth) (?:to note|noting) that|it should be noted that|needless to say,|as we all know,)[ \t]+/gi,
      null,
      '试着从主语开始写。删完记得调整大小写。',
      'Try opening with the subject. Check capitalization after trimming.',
    ],
    [
      'wordy',
      /\b(?:in order to)\b/g,
      'to',
      '缩成一个词后，目的还清楚吗？',
      'See if one word still states the purpose.',
    ],
    ['wordy', /\b(?:at this point in time)\b/g, 'now', '这里说的是现在吗？', 'If you mean now, say so.'],
    [
      'wordy',
      /\b(?:due to the fact that)\b/g,
      'because',
      '把原因直接连到结果。',
      'Connect the cause to the result directly.',
    ],
    [
      'vague',
      /\b(?:game[- ]chang(?:ing|er)|cutting[- ]edge|seamless(?:ly)?|world[- ]class|revolutionary|unparalleled|ever[- ]evolving|groundbreaking|holistic|paradigm shift|unlock the power of)\b/gi,
      null,
      '有什么可以让读者亲自试一遍？',
      'What could a reader try or verify?',
    ],
    [
      'claim',
      /\b(?:dramatically|significantly|massively) (?:improv|reduc|increas|boost|decreas)\w*\b/gi,
      null,
      '给出实际变化和比较对象。',
      'Give the change and the point of comparison.',
    ],
    [
      'echo',
      /\b(the|and|for|to|of|a|in|on|with|this|is|are|was|if)([ \t]+)\1\b/gi,
      (match) => match[1],
      '同一个词紧挨着写了两次。',
      'This word appears twice in a row.',
    ],
    [
      'echo',
      /(我们|他们|可能|可以|已经|然后|因为|但是|这个|同时)\1/gu,
      (match) => match[1],
      '这里连续出现了两个相同的词。',
      'This word appears twice in a row.',
    ],
  ];

  function normalize(source) {
    if (typeof source !== 'string') throw new TypeError('Expected text');
    if (source.includes('\0')) throw new Error('binary');
    if (source.length > limit) throw new Error('large');
    return source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  }

  // Same number of UTF-16 units as the original. Do not combine text across a masked region.
  const mask = (s) => '\0'.repeat(s.length);
  function prose(line) {
    return line
      .replace(/(`{1,12})[^`\n]*?\1/g, mask)
      .replace(/!?\[[^\[\]\n]*\]\((?:[^()\n]|\([^()\n]*\))*\)/g, mask)
      .replace(/<[^>\n]{0,512}>/g, mask)
      .replace(/(?:https?:\/\/|www\.)[^\s，。！？；、]+/gi, mask)
      .replace(/[“「『][^”」』\n]{0,384}[”」』]/gu, mask)
      .replace(/"[^"\n]{0,384}"/g, mask);
  }

  function* paragraphs(text, protect) {
    let fence = '',
      front = false,
      pos = 0,
      row = 0;
    const hasHeader = /^---[ \t]*\n[\s\S]*?\n(?:---|\.\.\.)[ \t]*(?:\n|$)/.test(text);
    for (const line of text.split('\n')) {
      const start = pos;
      pos += line.length + 1;
      row++;
      if (protect) {
        if (row === 1 && hasHeader) {
          front = true;
          continue;
        }
        if (front) {
          if (/^(?:---|\.\.\.)\s*$/.test(line)) front = false;
          continue;
        }
        if (fence) {
          const end = line.trim();
          if (end.length >= fence.length && [...end].every((x) => x === fence[0])) fence = '';
          continue;
        }
        const open = /^ {0,3}(`{3,}|~{3,})/.exec(line);
        if (open) {
          fence = open[1];
          continue;
        }
        if (/^(?: {4}|\t| {0,3}>| {0,3}\[[^\]]+\]:\s)/.test(line)) continue;
      }
      yield { start, row, line: protect ? prose(line) : line };
    }
  }

  function inspect(text, options = {}) {
    if (text.length > limit) throw new Error('large');
    const hits = [];
    const watched = [...new Set((options.watch || []).map((t) => t.trim()).filter(Boolean))];
    if (watched.length > 24 || watched.some((x) => x.length > 60 || /[\0\r\n]/.test(x)))
      throw new Error('watch');
    let lastOpening = '',
      repeats = 0,
      lastRow = -1;
    for (const { start, row, line } of paragraphs(text, options.protect !== false)) {
      if (!line.trim()) continue;
      const local = [];
      function add(kind, offset, phrase, edit, zh, en) {
        if (phrase.includes('\0')) return;
        const at = start + offset;
        local.push({
          kind,
          start: at,
          end: at + phrase.length,
          row,
          column: offset + 1,
          phrase,
          edit,
          zh,
          en,
        });
      }
      // Three consecutive sentences with the same opening may sound mechanical.
      if (row - lastRow > 2) repeats = 0;
      lastRow = row;
      for (const sentence of line.matchAll(/[^。！？.!?]+/gu)) {
        const prefix = /^\s*([\p{Script=Han}]{3}|[a-z]+[ \t]+[a-z]+\b)/iu.exec(sentence[0]);
        const phrase = prefix ? prefix[1] : '';
        const key = phrase.toLowerCase();
        repeats = key && key === lastOpening ? repeats + 1 : 1;
        lastOpening = key;
        if (repeats >= 3) {
          const offset = sentence.index + prefix[0].length - phrase.length;
          add(
            'opening',
            offset,
            phrase,
            null,
            '连续三句用了同一个开头。念一遍，听听排比有没有用。',
            'Three sentences share this opening. Read them aloud to check the rhythm.'
          );
        }
      }
      for (const word of watched) {
        for (let i = line.indexOf(word); i >= 0; i = line.indexOf(word, i + word.length)) {
          add('watch', i, word, null, '你把这个词加进了留意清单。', 'This is on your watch list.');
        }
      }
      for (const [kind, re, change, zh, en] of rules) {
        for (const match of line.matchAll(re)) {
          const edit = typeof change === 'function' ? change(match) : change;
          add(kind, match.index, match[0], edit, zh, en);
        }
      }
      local.sort(
        (a, b) =>
          a.start - b.start || Number(b.kind === 'watch') - Number(a.kind === 'watch') || b.end - a.end
      );
      for (const hit of local) {
        if (!hits.length || hits[hits.length - 1].end <= hit.start) hits.push(hit);
      }
    }
    return hits;
  }

  function revise(text, hit, replacement) {
    if (text.slice(hit.start, hit.end) !== hit.phrase || typeof replacement !== 'string')
      throw new Error('stale');
    const changed = text.slice(0, hit.start) + replacement + text.slice(hit.end);
    if (changed.length > limit) throw new Error('large');
    return changed;
  }

  // A dismissal belongs to one occurrence. Edits before it shift the offsets.
  function shift(before, after, ignored) {
    if (!ignored.length || before === after) return ignored;
    let a = 0,
      b = before.length,
      c = after.length;
    while (a < b && a < c && before[a] === after[a]) a++;
    while (b > a && c > a && before[b - 1] === after[c - 1]) {
      b--;
      c--;
    }
    return ignored
      .filter((i) => i.end <= a || i.start >= b)
      .map((i) => (i.end <= a ? i : { ...i, start: i.start + c - b, end: i.end + c - b }));
  }

  return { normalize, inspect, revise, shift, limit };
})();
if (typeof module !== 'undefined') module.exports = PlainProof;
