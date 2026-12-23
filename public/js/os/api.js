// HTTP calls to the room API (§5). Every call returns plain data and never throws
// for game-level errors, so callers can print a terminal line instead.

// A connection can go silent without failing, and one such request would hold
// up every later refresh. Only silence counts: a slow link that still delivers
// is left alone.
const SILENCE_MS = 8000;

async function request(url, options) {
  const controller = new AbortController();
  let timer = null;
  const heard = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), SILENCE_MS);
  };
  heard();
  try {
    const response = await fetch(url, { ...options, credentials: 'same-origin', signal: controller.signal });
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    for (;;) {
      heard();
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
    }
    return { ok: response.ok, status: response.status, text: text + decoder.decode() };
  } finally {
    clearTimeout(timer);
  }
}

export function createApi(code) {
  const base = `/api/rooms/${encodeURIComponent(code)}`;

  async function getView() {
    const response = await request(`${base}/view`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) {
      const error = new Error(`view ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return JSON.parse(response.text);
  }

  async function act(body) {
    try {
      const response = await request(`${base}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body)
      });
      let data = {};
      try {
        data = JSON.parse(response.text);
      } catch (error) {
        if (response.ok) throw error; // half a reply is not a success
      }
      if (!response.ok || data.ok === false || data.success === false) {
        return {
          ok: false,
          status: response.status,
          code: data.code || 'ERROR',
          message: data.message || '連線異常，請再試一次。',
          view: data.view || null
        };
      }
      return { ok: true, result: data.result || {}, view: data.view || null };
    } catch {
      // Only the reply may be missing, so do not claim it was never sent.
      const message = navigator.onLine === false
        ? '訊號中斷，指令沒有送出。'
        : '訊號中斷，不確定有沒有送出。等畫面更新，沒看到再送一次。';
      return { ok: false, code: 'NETWORK', message, view: null };
    }
  }

  return { getView, act };
}
