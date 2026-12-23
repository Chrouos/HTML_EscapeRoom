const crypto = require('node:crypto');

const JOIN_KEY_COOKIE = 'orpheus_join';
// Longer than any room lives: a room in use must not outlast its players' seats.
const COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function roomTokenCookieName(roomCode) {
  return `orpheus_${String(roomCode)}`;
}

function parseCookieHeader(header) {
  const cookies = {};
  if (typeof header !== 'string' || header.trim() === '') return cookies;

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator <= 0) continue;
    const name = part.slice(0, separator).trim();
    const encodedValue = part.slice(separator + 1).trim();
    try {
      cookies[name] = decodeURIComponent(encodedValue);
    } catch {
      cookies[name] = encodedValue;
    }
  }
  return cookies;
}

function serializeCookie(name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(String(value))}`];
  parts.push(`Path=${options.path || '/'}`);
  parts.push(`Max-Age=${options.maxAge ?? COOKIE_MAX_AGE_SECONDS}`);
  if (options.httpOnly !== false) parts.push('HttpOnly');
  parts.push(`SameSite=${options.sameSite || 'Lax'}`);
  if (options.secure === true) parts.push('Secure');
  return parts.join('; ');
}

function readRoomToken(request, roomCode) {
  return parseCookieHeader(request.headers.cookie)[roomTokenCookieName(roomCode)] || null;
}

function setRoomToken(response, roomCode, token) {
  response.append('Set-Cookie', serializeCookie(roomTokenCookieName(roomCode), token));
}

// Identifies the browser before it has a seat. If the reply that carried the
// seat's token is lost (double Enter, dropped connection), the same browser can
// ask again and get the same seat instead of "room full".
function readJoinKey(request) {
  return parseCookieHeader(request.headers.cookie)[JOIN_KEY_COOKIE] || null;
}

function ensureJoinKey(request, response) {
  if (readJoinKey(request)) return;
  response.append('Set-Cookie', serializeCookie(JOIN_KEY_COOKIE, crypto.randomBytes(24).toString('base64url')));
}

module.exports = {
  readJoinKey,
  ensureJoinKey,
  parseCookieHeader,
  roomTokenCookieName,
  serializeCookie,
  readRoomToken,
  setRoomToken
};
