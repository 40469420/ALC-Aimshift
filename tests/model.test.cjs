const test = require('node:test');
const assert = require('node:assert/strict');
const Aim = require('../model.js');

test('4–3 and the first fractional ADS step', () => {
  assert.deepEqual(Aim.profile('hip', 4), [240, 200, 220, 0, 30, 0]);
  assert.deepEqual(Aim.profile('ads', 3), [110, 75, 30, 30, 100, 25]);
  assert.deepEqual(Aim.profile('ads', 3.1), [114, 75.5, 27, 27, 100, 25]);
  assert.deepEqual(Aim.profile('ads', 4), [150, 80, 0, 0, 0, 0]);
});

for (const mode of ['hip', 'ads']) {
  test(mode + ' preserves every hundredth from 1.00 to 7.00', () => {
    for (let n = 100; n <= 700; n++) {
      const sensitivity = n / 100;
      const row = Aim.profile(mode, sensitivity);
      assert.equal(Aim.closest(mode, row).value, sensitivity);
      assert.ok(row.every(value => Number.isFinite(value) && value >= 0));
      for (const axis of [0, 1]) {
        const max = row[axis] + row[axis + 2];
        assert.ok(Math.abs(Aim.full(2000, row, axis) - max) < 1e-6);
      }
    }
  });

  test(mode + ' identifies the shared upper endpoint', () => {
    assert.deepEqual(Aim.profile(mode, 7), Aim.profile(mode, 8));
    assert.equal(Aim.closest(mode, Aim.profile(mode, 8)).value, 7);
  });
}

test('reverse matching handles a custom pair and a zero input', () => {
  const result = Aim.closest('ads', [130, 75]);
  assert.equal(result.value.toFixed(2), '3.48');
  assert.ok(result.error > 0);
  assert.equal(Aim.closest('ads', [0, 0]).value, 1);
});

test('the ADS boost waits for the delay and follows the ramp points', () => {
  const ads = Aim.profile('ads', 3);
  assert.equal(Aim.full(249, ads, 0), 110);
  assert.equal(Aim.full(550, ads, 0), 114.5);
  assert.equal(Aim.full(850, ads, 0), 122);
  assert.equal(Aim.full(1250, ads, 0), 140);
});

test('response curves respect both thresholds and remain monotonic', () => {
  assert.equal(Aim.response(50, [0, 0, 10]), 0.25);
  for (let curve = 0; curve <= 30; curve++) {
    const settings = [15, 2, curve];
    assert.equal(Aim.response(15, settings), 0);
    assert.equal(Aim.response(98, settings), 1);
    let previous = 0;
    for (let x = 0; x <= 100; x++) {
      const y = Aim.response(x, settings);
      assert.ok(y >= previous && y <= 1);
      previous = y;
    }
  }
});
