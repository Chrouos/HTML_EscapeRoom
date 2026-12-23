// API errors are JSON { ok: false, code, message }; page errors re-render the
// terminal login screen with a message.

const { GameError } = require('../game/errors');
const { ensureJoinKey } = require('../utils/cookies');

function isApiPath(request) {
  return request.path === '/api' || request.path.startsWith('/api/');
}

function apiNotFoundHandler(request, response) {
  response.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Not found' });
}

function pageNotFoundHandler(request, response) {
  ensureJoinKey(request, response);
  response.status(404).render('index', { error: '找不到這個頁面。', prefillCode: null });
}

function describe(error) {
  if (error instanceof GameError) return { status: error.status, code: error.code, message: error.message };
  if (error.type === 'entity.parse.failed') return { status: 400, code: 'BAD_JSON', message: '請求格式錯誤。' };
  if (error.type === 'entity.too.large') return { status: 413, code: 'TOO_LARGE', message: '請求太大。' };
  if (error.status >= 400 && error.status < 500) return { status: error.status, code: 'BAD_REQUEST', message: '請求格式錯誤。' };
  return { status: 500, code: 'INTERNAL_ERROR', message: '伺服器發生錯誤。' };
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error);
  const { status, code, message } = describe(error);
  if (status >= 500) console.error(error);

  if (isApiPath(request)) return response.status(status).json({ ok: false, code, message });
  ensureJoinKey(request, response);
  return response.status(status).render('index', { error: message, prefillCode: null }, (renderError, html) => {
    if (renderError) return response.type('text').send(message);
    return response.send(html);
  });
}

module.exports = { errorHandler, apiNotFoundHandler, pageNotFoundHandler };
