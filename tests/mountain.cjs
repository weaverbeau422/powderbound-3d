// Run with node --test tests/mountain.cjs. Use the same script the browser loads.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const source = readFileSync(join(__dirname, '../mountain.js'), 'utf8');
const { createCourse, TILE } = require('node:vm').runInNewContext(
  source + '\n;({createCourse, TILE})'
);

function run(seed = 1) {
  const events = [];
  const g = createCourse(seed, name => events.push(name));
  function ride(to, dir = 0) {
    while (!g.dead && g.distance < to) {
      const before = g.distance;
      g.advance(1 / 120, dir);
      assert.ok(g.distance > before, 'forward motion stalled');
    }
  }
  return { g, events, ride };
}

test('opening ramp launches automatically over the log and awards seven stars', () => {
  const { g, events, ride } = run();
  ride(32);
  assert.ok(g.rampHeight > 0);
  assert.equal(g.stars, 4);
  ride(43);
  assert.ok(g.y > 2);
  ride(55);
  assert.ok(!g.dead && g.y === 0);
  assert.equal(g.stars, 7);
  assert.equal(g.score, 55 + 7 * 25);
  assert.deepEqual(events.filter(e => e !== 'coin'), ['ramp', 'land']);
});

test('a missed jump at the first ravine leads to a fall and one crash', () => {
  const { g, events, ride } = run();
  ride(77);
  assert.equal(g.ahead.large, false);
  ride(82);
  assert.ok(g.falling && !g.dead && g.y < 0);
  g.jump();
  ride(90);
  assert.ok(g.dead);
  assert.equal(g.reason, 'ravine');
  assert.deepEqual(events.slice(-2), ['fall', 'crash']);
});

test('jumping at the first frame of the cue or after a reaction delay clears the gap', () => {
  for(const delay of [0, .15, .3]) {
    const {g,ride} = run();
    ride(55);
    while (!g.ahead?.jumpNow && g.distance < 80) g.advance(1/120,0);
    assert.ok(g.ahead?.jumpNow);
    for(let i=0;i<120*delay;i++)g.advance(1/120,0);
    g.jump();
    ride(98);
    assert.ok(!g.dead && !g.falling && g.y === 0);
  }
});

test('one manual jump clears the small ravine, but a second cannot clear the wide one', () => {
  const { g, events, ride } = run();
  ride(77);
  g.jump();
  ride(84);
  assert.ok(g.y > 1);
  g.jump(); // No double jump.
  ride(95);
  assert.ok(!g.dead && g.y === 0 && g.vy === 0);
  assert.deepEqual(events.filter(e => e !== 'coin'), ['ramp', 'land', 'jump', 'land']);
  ride(152);
  assert.equal(g.ahead.large, true);
  g.jump();
  ride(190);
  assert.ok(g.dead && g.reason === 'ravine' && g.distance < 186);
});

test('steering into a tree ends the run and freezes the score', () => {
  const { g, events, ride } = run();
  ride(15, -1);
  assert.ok(g.dead && ['fir', 'fir2'].includes(g.reason));
  const score = g.score;
  g.advance(1 / 120, 1);
  assert.equal(g.score, score);
  assert.deepEqual(events, ['crash']);
});

test('either side bypasses the wide ravine, but neither tile seam stays clear', () => {
  for (const side of [-1, 1]) {
    const { g, ride } = run();
    ride(77);
    g.jump();
    ride(116);
    ride(143, side);
    ride(200);
    assert.ok(!g.dead && Math.abs(g.x - side * TILE / 2) < 0.25);
    ride(1000);
    assert.ok(g.dead && g.reason !== 'ravine');
  }
});

test('a seeded kilometer run traverses the mountain in both directions using only inputs', () => {
  const { g, events, ride } = run(266);
  ride(77);
  g.jump();
  ride(116);
  ride(537, -1);
  assert.ok(g.x < -300);
  ride(867, 1);
  ride(871); // Briefly straighten to dodge a log.
  ride(1010, 1);
  assert.ok(!g.dead && g.x > -20 && g.speed > 24);
  assert.equal(events.filter(e => e === 'milestone').length, 4);
});

test('distant tile corners have continuous height, bounded streaming and repeatable scenery', () => {
  const { g } = run(266);
  // Only this geometry check repositions the sled. Cross both seams by 2 mm.
  function corner(i, j) {
    function sample(offset) {
      g.x = (i - 0.5) * TILE + offset;
      g.distance = j * TILE + offset;
      g.advance(0, 0);
      assert.equal(g.tiles.size, 54);
      assert.equal(g.near.length, 9);
      assert.ok(g.near.some(t => t.i === i && t.j === j));
      return g.height;
    }
    assert.ok(Math.abs(sample(-0.001) - sample(0.001)) < 0.002);
    return g.tiles.get(i + ',' + j);
  }
  const original = corner(6, 22);
  corner(-97, 200);
  corner(101, 1000);
  corner(-132, 5000);
  assert.ok(!g.tiles.has(original.key));
  const regenerated = corner(6, 22);
  assert.notEqual(regenerated, original);
  assert.deepEqual(regenerated, original);
});
