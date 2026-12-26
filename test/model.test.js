import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseModel } from '../src/advanced.js';

test('a web page where model.json should be (a development server) gets a message that tells what to do', () => {
  assert.throws(() => parseModel('<!doctype html><html>', new ArrayBuffer(0)), /not JSON.*<!doctype html>.*Bundlers/s);
});

test('model files that do not match are refused', () => {
  const description = { format: 1, tensors: [{ name: 'a', shape: [2] }] };
  assert.throws(() => parseModel(JSON.stringify(description), new ArrayBuffer(4)), /too short/);
  assert.throws(() => parseModel(JSON.stringify(description), new ArrayBuffer(12)), /too long/);
  assert.throws(() => parseModel({ ...description, format: 3 }, new ArrayBuffer(8)), /formats 1 and 2, not 3/);
});
