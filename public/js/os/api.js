// HTTP calls to the room API (§5). Every call returns plain data and never throws
// for game-level errors, so callers can print a terminal line instead.

export function createApi(code) {
  const base = `/api/rooms/${encodeURIComponent(code)}`;

  async function getView() {
    const response = await fetch(`${base}/view`, {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) {
      const error = new Error(`view ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  async function act(body) {
    try {
      const response = await fetch(`${base}/action`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await response.json().catch(() => ({}));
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
      return { ok: false, code: 'NETWORK', message: '訊號中斷，指令沒有送出。', view: null };
    }
  }

  return { getView, act };
}
