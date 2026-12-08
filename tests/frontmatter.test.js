'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fm = require('../scripts/lib/frontmatter');

test('parses scalars, quoted values and lists', () => {
  const { data, body } = fm.parse('---\nname: x\ndescription: "a: b"\npaths:\n  - "**/*.py"\n  - src/**\n---\nBody\n');
  assert.deepEqual(data, { name: 'x', description: 'a: b', paths: ['**/*.py', 'src/**'] });
  assert.equal(body, 'Body\n');
});

test('no frontmatter returns the whole text as body', () => {
  const r = fm.parse('# Title\n');
  assert.equal(r.hasFrontmatter, false);
  assert.equal(r.body, '# Title\n');
});

test('malformed lines throw', () => {
  assert.throws(() => fm.parse('---\njust words\n---\n'), /not "key: value"/);
});

test('stringify round-trips', () => {
  const data = { description: 'Uses: colons', alwaysApply: false, globs: '**/*.ts, **/*.tsx' };
  const parsed = fm.parse(`${fm.stringify(data)}body`).data;
  assert.equal(parsed.description, 'Uses: colons');
  assert.equal(parsed.alwaysApply, 'false');
  assert.equal(parsed.globs, '**/*.ts, **/*.tsx');
});
