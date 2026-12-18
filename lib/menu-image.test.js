import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMenuImage } from './menu-image.js';

test('builds a PNG menu card with dynamic mode and prefix input', () => {
  const image = buildMenuImage({ mode: 'private', prefix: '!', total: 194 });

  assert.deepEqual([...image.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(image.toString('ascii', 12, 16), 'IHDR');
  assert.equal(image.readUInt32BE(16), 960);
  assert.equal(image.readUInt32BE(20), 520);
});
