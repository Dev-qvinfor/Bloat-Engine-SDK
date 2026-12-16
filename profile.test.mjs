import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { validateProfile } from './profile.mjs';

const qwen = readFileSync(new URL('./architectures/qwen3.json', import.meta.url), 'utf8');

test('accepts the existing architecture profile', () => {
  assert.doesNotThrow(() => validateProfile(qwen, 'qwen3.json'));
});

test('shipped MoE profiles select the right routing and attention settings', () => {
  for (const [id, graph, rope, norm] of [
    ['qwen2moe', 'shared-expert-moe', 'split-half', false],
    ['qwen3moe', 'moe-transformer', 'split-half', true],
    ['llama', 'dense-or-moe', 'interleaved', false],
  ]) {
    const file = `${id}.json`;
    const source = readFileSync(new URL(`./architectures/${file}`, import.meta.url), 'utf8');
    validateProfile(source, file);
    const profile = JSON.parse(source);
    assert.equal(profile.graph, graph);
    assert.equal(profile.rope_layout, rope);
    assert.equal(profile.qk_norm, norm);
    assert.equal(profile.require_qkv_bias, false);
  }
});

test('compatible GGUF IDs can reuse each MoE graph without new validator code', () => {
  for (const graph of ['moe-transformer', 'shared-expert-moe', 'dense-or-moe']) {
    const profile = { ...JSON.parse(qwen), architecture: 'example_moe', graph };
    validateProfile(JSON.stringify(profile), 'example_moe.json');
    assert.throws(() => validateProfile(JSON.stringify(profile), 'other.json'), /Filename/);
    profile.allow_llama3_rope_scaling = true;
    assert.throws(() => validateProfile(JSON.stringify(profile), 'example_moe.json'), /rope_layout/);
  }
});

test('rejects unsupported routing and model-specific expert metadata in profiles', () => {
  const profile = { ...JSON.parse(qwen), architecture: 'example_moe', graph: 'moe-transformer' };
  const validate = changes => validateProfile(JSON.stringify({ ...profile, ...changes }), 'example_moe.json');
  for (const graph of [undefined, 'grouped-moe', 'moe', 1]) {
    assert.throws(() => validate({ graph }), /Invalid or missing field: graph/);
  }
  for (const field of ['expert_count', 'expert_used_count', 'expert_feed_forward_length']) {
    assert.throws(() => validate({ [field]: 8 }), /Unknown field/);
  }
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
