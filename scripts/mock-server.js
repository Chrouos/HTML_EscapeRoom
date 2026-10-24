// Frontend dev server: the real engine + routes, fed with the short demo
// content in scripts/mock-content.js (3 chapters) so the client can be
// developed and screenshotted without the full game content.
//
//   node scripts/mock-server.js            → http://localhost:3300/
//   PORT=3400 node scripts/mock-server.js
//
// ORPHEUS_DEBUG is on, so POST /api/rooms/:code/debug { op: 'jump', chapter }
// / { op: 'evidence', count } / { op: 'power', remainingMs } work here.

process.env.ORPHEUS_DEBUG = process.env.ORPHEUS_DEBUG || '1';

const { createApp } = require('../app');
const { startServer } = require('../server');
const content = require('./mock-content');

const port = Number(process.env.PORT) || 3300;
startServer({ port, app: createApp({ content }) });
