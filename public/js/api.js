window.ExpimApi = (() => {
  async function get(path, params = {}) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        search.set(key, String(value));
      }
    }

    const response = await fetch(`${path}${search.size ? `?${search.toString()}` : ''}`, {
      headers: { Accept: 'application/json' }
    });
    const payload = await response.json().catch(() => null);

    if (!response.ok || !payload?.success) {
      throw new Error(payload?.error || `Ошибка запроса: HTTP ${response.status}`);
    }
    return payload.data;
  }

  return { get };
})();
