// Express app factory. Tests pass fixture content, a fake clock and their
// own views; production uses the real content and Date.now.

const path = require('node:path');
const express = require('express');
const logger = require('morgan');

const { createEngine } = require('./game/engine');
const { createStore } = require('./game/store');
const { createPageRoutes } = require('./routes/pages');
const { createApiRoutes } = require('./routes/api');
const { errorHandler, apiNotFoundHandler, pageNotFoundHandler } = require('./middleware/errorHandler');
const { attachLive } = require('./realtime/live');

function createApp({ content, now = Date.now, viewsDir = path.join(__dirname, 'views') } = {}) {
  const engine = createEngine(content || require('./game/content'), { now });
  const store = createStore({ engine, now });
  const app = express();

  app.locals.engine = engine;
  app.locals.store = store;
  app.disable('x-powered-by');
  app.set('views', viewsDir);
  app.set('view engine', 'ejs');

  app.use(logger('dev', { skip: (request) => request.app.get('env') === 'test' }));
  app.use('/public', express.static(path.join(__dirname, 'public')));
  app.use(express.json({ limit: '16kb' }));
  app.use(express.urlencoded({ extended: false, limit: '16kb' }));

  app.use('/', createPageRoutes({ store }));
  app.use('/api', createApiRoutes({ store, engine }));
  app.use('/api', apiNotFoundHandler);
  app.use(pageNotFoundHandler);
  app.use(errorHandler);

  // Wires the /live WebSocket onto an http.Server.
  app.attachLive = (server, options = {}) => attachLive({ server, store, ...options });
  return app;
}

module.exports = { createApp };
