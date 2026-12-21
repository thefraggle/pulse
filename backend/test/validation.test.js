const test = require('node:test');
const assert = require('node:assert/strict');

const {
  asString,
  asRoomCode,
  asId,
  asPositiveMinutes,
  asStarRating
} = require('../utils/validation');

test('asString accepts trimmed non-empty strings within maxLen', () => {
  assert.equal(asString('  hello world  '), 'hello world');
  assert.equal(asString('abc', 3), 'abc');
});

test('asString rejects non-strings, empty/whitespace strings, and overlong strings', () => {
  assert.equal(asString({ $ne: 'admin' }), null);
  assert.equal(asString(['a']), null);
  assert.equal(asString(123), null);
  assert.equal(asString(null), null);
  assert.equal(asString(undefined), null);
  assert.equal(asString('   '), null);
  assert.equal(asString('abcd', 3), null);
});

test('asRoomCode normalizes valid 6-char alphanumeric codes to uppercase', () => {
  assert.equal(asRoomCode('abc234'), 'ABC234');
  assert.equal(asRoomCode(' XYZ789 '), 'XYZ789');
});

test('asRoomCode rejects objects and malformed codes', () => {
  assert.equal(asRoomCode({ $ne: 'ABC123' }), null);
  assert.equal(asRoomCode('ABC12'), null);
  assert.equal(asRoomCode('ABC1234'), null);
  assert.equal(asRoomCode('ABC-12'), null);
  assert.equal(asRoomCode(null), null);
});

test('asId accepts UUIDs and safe alphanumeric-dash IDs, rejects object injection', () => {
  assert.equal(asId('550e8400-e29b-41d4-a716-446655440000'), '550e8400-e29b-41d4-a716-446655440000');
  assert.equal(asId('  room-123  '), 'room-123');
  assert.equal(asId({ $ne: '1' }), null);
  assert.equal(asId(''), null);
  assert.equal(asId('id with spaces'), null);
  assert.equal(asId('a'.repeat(65)), null);
});

test('asPositiveMinutes accepts valid positive numbers and numeric strings within max', () => {
  assert.equal(asPositiveMinutes(2), 2);
  assert.equal(asPositiveMinutes('0.5'), 0.5);
  assert.equal(asPositiveMinutes(1440), 1440);
  assert.equal(asPositiveMinutes(0), null);
  assert.equal(asPositiveMinutes(-5), null);
  assert.equal(asPositiveMinutes(1441), null);
  assert.equal(asPositiveMinutes('abc'), null);
  assert.equal(asPositiveMinutes({}), null);
});

test('asStarRating accepts integers 1..5 and rejects invalid values', () => {
  assert.equal(asStarRating(1), 1);
  assert.equal(asStarRating('5'), 5);
  assert.equal(asStarRating(0), null);
  assert.equal(asStarRating(6), null);
  assert.equal(asStarRating(3.5), null);
  assert.equal(asStarRating('3.5'), null);
  assert.equal(asStarRating({ $ne: 5 }), null);
});
