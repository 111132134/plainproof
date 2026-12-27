const test = require('node:test');
const assert = require('node:assert/strict');
const p = require('./proof');
const phrases = (s, opts) => p.inspect(s, opts).map((h) => h.phrase);
test('Chinese and English edits keep nearby text', () => {
  const t = '值得注意的是，我们我们只开了一盏灯。';
  const clean = p.revise(t, p.inspect(t)[0], '');
  const fix = p.inspect(clean)[0];
  assert.equal(p.revise(clean, fix, fix.edit), '我们只开了一盏灯。');
  assert.deepEqual(phrases('We used the the ramp in order to unload.'), ['the the', 'in order to']);
});
test('raw offsets and CRLF normalization', () => {
  const t = p.normalize('\uFEFF开场\r\n🎤 值得注意的是，门开了。\r乙');
  const [h] = p.inspect(t);
  assert.equal(h.row, 2);
  assert.equal(h.column, 4);
  assert.equal(t.slice(h.start, h.end), h.phrase);
  assert.equal(p.revise(t, h, ''), '开场\n🎤 门开了。\n乙');
});
test('fenced blocks, front matter, quoted speech, code and links', () => {
  const t = [
    '---',
    'description: 全方位',
    '---',
    '> 赋能',
    '    赋能',
    '`全方位`',
    '[赋能](doc.md)',
    '```js',
    '赋能',
    '```',
    '“赋能”',
    'https://example.org/赋能',
    '~~~',
    '赋能',
    '~~~',
    '大幅减少',
  ].join('\n');
  assert.deepEqual(phrases(t), ['大幅减少']);
  assert.ok(phrases(t, { protect: false }).length > 8);
});
test('never highlights across protected quotations', () => {
  assert.deepEqual(phrases('这不是“显著提升”，而是预算估算。'), []);
  assert.deepEqual(phrases('不是潮湿，而是积水。'), ['不是潮湿，而是']);
});
test('watch terms are literal and duplicates are folded', () => {
  assert.deepEqual(phrases('a+b (a+b)<>[', { watch: ['a+b', 'a+b', '['] }), ['a+b', 'a+b', '[']);
  assert.throws(() => p.inspect('x', { watch: ['x'.repeat(61)] }), /watch/);
});
test('deliberate copy may be dismissed one instance at a time', () => {
  const a = '赋能，赋能。',
    b = '给读者看，赋能。',
    dismissed = [p.inspect(a)[1]];
  const [h] = p.shift(a, b, dismissed);
  assert.equal(b.slice(h.start, h.end), '赋能');
  assert.equal(p.shift(b, '给读者看，赋值。', [h]).length, 0);
});
test('stale selections, binary data and oversized text are rejected', () => {
  assert.throws(() => p.revise('new', p.inspect('the the')[0], 'the'), /stale/);
  assert.throws(() => p.normalize('a\0z'), /binary/);
  assert.throws(() => p.normalize('x'.repeat(60001)), /large/);
});
test('overlapping hints appear once', () => {
  const rows = p.inspect('深度赋能，赋能。', { watch: ['深度赋能'] });
  assert.equal(rows[0].kind, 'watch');
  assert.equal(rows.length, 2);
});
test('repeated sentence openings get a question, never an automatic edit', () => {
  for (const t of [
    '我们先看一楼。我们先找出口。我们先核对座位。',
    'We do this. We do that. We do more.',
  ]) {
    const hits = p.inspect(t);
    assert.equal(hits.length, 1);
    assert.equal(hits[0].kind, 'opening');
    assert.equal(hits[0].edit, null);
  }
});
test('a horizontal rule with no closing delimiter does not hide the draft', () => {
  assert.deepEqual(phrases('---\n\n赋能'), ['赋能']);
  assert.deepEqual(phrases('['.repeat(59000) + '[赋能](x)'), []);
});
