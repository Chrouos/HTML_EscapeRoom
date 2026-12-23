// Live updates: a WebSocket that says "revision changed", with quiet fallbacks.
// If the socket is down we poll every 3 s and retry the socket with backoff.
// The only visible trace is a tiny glyph in the status bar.

const POLL_MS = 3000;
const SAFETY_POLL_MS = 15000; // a socket can die without ever closing
const MIN_RETRY = 1000;
const MAX_RETRY = 20000;

export function createLive({ code, onRevision, onStatus = () => {} }) {
  let socket = null;
  let retryMs = MIN_RETRY;
  let retryTimer = null;
  let pollTimer = null;
  let stopped = false;

  function setStatus(status) {
    onStatus(status);
  }

  function startPolling() {
    if (pollTimer || stopped) return;
    setStatus('poll');
    pollTimer = setInterval(() => onRevision(null), POLL_MS);
  }

  function stopPolling() {
    clearInterval(pollTimer);
    pollTimer = null;
  }

  function scheduleReconnect() {
    if (stopped || retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, retryMs);
    retryMs = Math.min(MAX_RETRY, retryMs * 2);
  }

  function connect() {
    if (stopped || !('WebSocket' in window)) {
      startPolling();
      return;
    }
    let opened = false;
    let ws;
    try {
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${proto}//${location.host}/live?room=${encodeURIComponent(code)}`);
    } catch {
      startPolling();
      scheduleReconnect();
      return;
    }
    socket = ws;
    ws.addEventListener('open', () => {
      if (ws !== socket) return;
      opened = true;
      retryMs = MIN_RETRY;
      stopPolling();
      setStatus('live');
      onRevision(null); // catch up on anything missed while offline
    });
    ws.addEventListener('message', event => {
      if (ws !== socket) return;
      try {
        const data = JSON.parse(event.data);
        if (data && data.type === 'revision') onRevision(data.revision ?? null);
      } catch {
        // ignore malformed frames
      }
    });
    ws.addEventListener('close', () => {
      if (ws !== socket) return; // replaced by reset()
      socket = null;
      if (stopped) return;
      startPolling();
      scheduleReconnect();
      if (!opened) setStatus('poll');
    });
    ws.addEventListener('error', () => {
      // close follows; nothing to show
    });
  }

  const safetyTimer = setInterval(() => {
    if (!pollTimer) onRevision(null);
  }, SAFETY_POLL_MS);
  const catchUp = () => {
    if (document.visibilityState === 'visible') onRevision(null);
  };
  document.addEventListener('visibilitychange', catchUp);
  window.addEventListener('online', catchUp);

  connect();
  // Until the socket confirms, keep the game moving.
  setTimeout(() => {
    if (!socket || socket.readyState !== 1) startPolling();
  }, 2500);

  return {
    // A request timed out, so this socket is probably dead too. Its close
    // handshake would hang as well: drop it and start over.
    reset() {
      if (stopped) return;
      const dead = socket;
      socket = null;
      if (dead) dead.close();
      startPolling();
      scheduleReconnect();
    },
    stop() {
      stopped = true;
      clearInterval(safetyTimer);
      document.removeEventListener('visibilitychange', catchUp);
      window.removeEventListener('online', catchUp);
      stopPolling();
      clearTimeout(retryTimer);
      if (socket) socket.close();
    }
  };
}
