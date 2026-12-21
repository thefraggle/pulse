const ROOM_CODE_REGEX = /^[A-Z0-9]{6}$/;
const SAFE_ID_REGEX = /^[A-Za-z0-9-]{1,64}$/;

/**
 * Validate and trim a non-empty string within an optional maximum length.
 * Returns null for non-strings (e.g. object injection payloads), empty strings, or oversized input.
 */
function asString(value, maxLen = 500) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

/**
 * Validate and normalize a 6-character alphanumeric room code to uppercase.
 */
function asRoomCode(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toUpperCase();
  return ROOM_CODE_REGEX.test(normalized) ? normalized : null;
}

/**
 * Validate a database ID (UUID or safe alphanumeric-dash identifier).
 */
function asId(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return SAFE_ID_REGEX.test(trimmed) ? trimmed : null;
}

/**
 * Validate positive timer duration in minutes.
 */
function asPositiveMinutes(value, max = 1440) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0 || num > max) return null;
  return num;
}

/**
 * Validate a 1..5 integer star rating.
 */
function asStarRating(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !/^[1-5]$/.test(value.trim())) return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 5) return null;
  return num;
}

module.exports = {
  asString,
  asRoomCode,
  asId,
  asPositiveMinutes,
  asStarRating
};
