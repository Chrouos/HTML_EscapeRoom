// Starts the app on a random port with fixture content, fixture views and a
// controllable clock. Returns { baseUrl, app, store, clock, close }.

const http = require('node:http');
const path = require('node:path');
const { createApp } = require('../../app');
const fixtureContent = require('../fixtures/content');

function createClock(start = Date.UTC(2038, 3, 19, 15, 40)) {
  let current = start;
  return {
    now: () => current,
    advance: (ms) => { current += ms; return current; },
    set: (value) => { current = value; }
  };
}

async function startTestServer({ content = fixtureContent, clock = createClock(), liveOptions = {} } = {}) {
  const app = createApp({
    content,
    now: clock.now,
    viewsDir: path.join(__dirname, '..', 'fixtures', 'views')
  });
  app.set('env', 'test');
  const server = http.createServer(app);
  const live = app.attachLive(server, liveOptions);

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    port,
    app,
    store: app.locals.store,
    clock,
    live,
    async close() {
      await live.close();
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
  };
}

module.exports = { startTestServer, createClock };
