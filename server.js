const http = require('node:http');
const { createApp } = require('./app');

function startServer({ port = Number(process.env.PORT) || 3000, app = createApp() } = {}) {
  const server = http.createServer(app);
  const live = app.attachLive(server);

  server.listen(port, () => {
    console.log(`ORPHEUS v3 listening on http://localhost:${port}/`);
    if (process.env.ORPHEUS_DEBUG === '1') console.log('ORPHEUS_DEBUG=1: debug endpoint enabled.');
  });

  async function stop() {
    await live.close();
    await new Promise((resolve) => server.close(resolve));
  }

  return { server, live, stop };
}

if (require.main === module) {
  const { stop } = startServer();
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => stop().finally(() => process.exit(0)));
  }
}

module.exports = { startServer };
