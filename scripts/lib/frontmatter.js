'use strict';
/**
 * Minimal YAML-frontmatter reader/writer for the subset this repo uses:
 * `key: value` scalars (optionally quoted) and `key:` followed by `- item` lists.
 * Kept dependency-free on purpose so hooks and the installer run with plain Node.
 */

const FENCE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

function unquote(v) {
  const s = v.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.slice(1, -1);
  return s;
}

/** Parse a markdown document into { data, body }. Throws on malformed frontmatter lines. */
function parse(text) {
  const src = String(text).replace(/^﻿/, '');
  const m = src.match(FENCE);
  if (!m) return { data: {}, body: src, hasFrontmatter: false };
  const data = {};
  let listKey = null;
  m[1].split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || line.trim().startsWith('#')) return;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) {
      data[listKey].push(unquote(item[1]));
      return;
    }
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!kv) throw new Error(`frontmatter line ${i + 1} is not "key: value": ${line}`);
    const [, key, value] = kv;
    if (value === '') {
      data[key] = [];
      listKey = key;
    } else {
      data[key] = unquote(value);
      listKey = null;
    }
  });
  return { data, body: src.slice(m[0].length), hasFrontmatter: true };
}

function needsQuote(v) {
  return /^[\s>|*&!%@`'"{[]|[:#]\s|\s$|^$|^(true|false|null|yes|no)$/i.test(v) || /: /.test(v);
}

/** Serialize { key: string | string[] | boolean } back to a frontmatter block. */
function stringify(data) {
  const lines = ['---'];
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined || v === null) continue;
    if (Array.isArray(v)) {
      lines.push(`${k}:`);
      v.forEach(item => lines.push(`  - ${JSON.stringify(String(item))}`));
    } else if (typeof v === 'boolean') {
      lines.push(`${k}: ${v}`);
    } else {
      const s = String(v);
      lines.push(`${k}: ${needsQuote(s) ? JSON.stringify(s) : s}`);
    }
  }
  lines.push('---', '');
  return lines.join('\n');
}

module.exports = { parse, stringify };
