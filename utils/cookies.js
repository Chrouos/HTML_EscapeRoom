const COOKIE_MAX_AGE_SECONDS = 6 * 60 * 60;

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

module.exports = {
  parseCookieHeader,
  roomTokenCookieName,
  serializeCookie,
  readRoomToken,
  setRoomToken
};
