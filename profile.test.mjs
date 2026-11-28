import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateProfile } from './profile.mjs';

const qwen = readFileSync(new URL('./architectures/qwen3.json', import.meta.url), 'utf8');

test('accepts the existing architecture profile', () => {
  assert.doesNotThrow(() => validateProfile(qwen, 'qwen3.json'));
});

test('rejects repeated fields, including the same field written with escapes', () => {
  for (const key of ['schema_version', '\\u0073chema_version']) {
    const repeated = qwen.replace('"schema_version": 1', `"schema_version": 1, "${key}": 1`);
    assert.throws(() => validateProfile(repeated, 'qwen3.json'), /Duplicate field: schema_version/);
  }
});

test('integer fields use the same numeric spelling as the engine catalog', () => {
  for (const value of ['1.0', '1e0']) {
    assert.throws(
      () => validateProfile(qwen.replace('"schema_version": 1', `"schema_version": ${value}`), 'qwen3.json'),
      /schema_version must use a nonnegative integer literal/,
    );
  }
  for (const value of ['0.0', '0e0', '-0']) {
    assert.throws(
      () => validateProfile(qwen.replace('"skip_rope_every": 0', `"skip_rope_every": ${value}`), 'qwen3.json'),
      /skip_rope_every must use a nonnegative integer literal/,
    );
  }
});
