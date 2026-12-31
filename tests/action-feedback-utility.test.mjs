import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');

test('shared action feedback exposes only explicit pending, success, failure, unconfirmed and clear states', async () => {
  const source = await read('../public/action-feedback.js');
  for (const method of ['showPending','showSuccess','showFailure','showUnconfirmed','clear']) {
    assert.match(source, new RegExp(method + ':'));
  }
  assert.match(source, /Object\.freeze/);
  assert.match(source, /role',type==='failure'\?'alert':'status'/);
  assert.match(source, /aria-live/);
  assert.match(source, /textContent=text/);
  assert.doesNotMatch(source, /innerHTML\s*=/);
});

test('feedback utility does not poll, fetch, or add dependencies', async () => {
  const source = await read('../public/action-feedback.js');
  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /setInterval\s*\(/);
  assert.doesNotMatch(source, /import\s+.*from/);
});
