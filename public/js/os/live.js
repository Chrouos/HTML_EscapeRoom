// Live updates: a WebSocket that says "revision changed", with quiet fallbacks.
// If the socket is down we poll every 3 s and retry the socket with backoff.
// The only visible trace is a tiny glyph in the status bar.

const POLL_MS = 3000;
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
    try {
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      socket = new WebSocket(`${proto}//${location.host}/live?room=${encodeURIComponent(code)}`);
    } catch {
      startPolling();
      scheduleReconnect();
      return;
    }
    socket.addEventListener('open', () => {
      opened = true;
      retryMs = MIN_RETRY;
      stopPolling();
      setStatus('live');
      onRevision(null); // catch up on anything missed while offline
    });
    socket.addEventListener('message', event => {
      try {
        const data = JSON.parse(event.data);
        if (data && data.type === 'revision') onRevision(data.revision ?? null);
      } catch {
        // ignore malformed frames
      }
    });
    socket.addEventListener('close', () => {
      socket = null;
      if (stopped) return;
      startPolling();
      scheduleReconnect();
      if (!opened) setStatus('poll');
    });
    socket.addEventListener('error', () => {
      // close follows; nothing to show
    });
  }

  connect();
  // Until the socket confirms, keep the game moving.
  setTimeout(() => {
    if (!socket || socket.readyState !== 1) startPolling();
  }, 2500);

  return {
    stop() {
      stopped = true;
      stopPolling();
      clearTimeout(retryTimer);
      if (socket) socket.close();
    }
  };
}
